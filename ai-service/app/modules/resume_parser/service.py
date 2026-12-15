import json
import re
import time

from click import prompt
from pydantic import ValidationError

from app.modules.resume_parser.schemas import (
    CandidateProfile,
    ResumeParseResponse,
)
from app.shared.llm.factory import get_llm_provider
from app.shared.text_processing.normalization import normalize_whitespace


def build_resume_prompt(resume_text: str) -> str:
    """
    Build the prompt used to extract structured information
    from the resume.
    """

    return f"""
You are an expert resume information extraction system
for AmbiHire, a recruitment platform.

TASK:
Extract all relevant candidate information from the supplied
resume and return it as structured JSON.

GENERAL RULES:

1. Resumes can have different layouts, formats and section names.
2. Identify information by meaning and context, not just headings.
3. Extract all relevant information, even from combined sections.
4. Never invent missing information.
5. Use null for missing individual fields.
6. Use empty arrays for missing lists.
7. Preserve the original meaning of extracted information.
8. Do not discard useful information simply because it
   appears under an unusual heading.

PERSONAL INFORMATION:
Extract name, email, phone, location and online profiles.

URL EXTRACTION RULES:
- Extract personal LinkedIn URLs into linkedin_url.
- Extract personal GitHub profile URLs into github_url.
- Extract personal portfolio or personal website URLs into portfolio_url.
- Extract project-specific URLs into the corresponding project's url field.
- Never classify a project demo, deployment, or repository URL as a personal portfolio URL.
- Do not invent or modify URLs.
- linkedin_url must contain the candidate's LinkedIn profile.
- github_url must contain the candidate's personal GitHub profile.
- portfolio_url must contain the candidate's personal portfolio website.
- Do not put individual project URLs in portfolio_url.

SKILLS:
- Identify programming languages, frameworks, libraries,
  databases, tools and other relevant skills.
- Preserve categories when they are explicitly provided.
- Group uncategorized skills under an appropriate category.
- Return categorized skill objects.

EDUCATION:
Extract every identifiable qualification, including school,
intermediate, undergraduate and postgraduate education.
Preserve institution, degree, dates, grades and location.

WORK EXPERIENCE:
Extract employment, internships and relevant professional roles.
Do not confuse academic projects with employment.

PROJECTS:
- Extract academic, personal and professional projects.
- Capture project name, description, technologies and URL.
- Combine numbered or bulleted descriptions into one string.
- Technologies must be returned as a list of strings.

CERTIFICATIONS:
- Extract certification name, issuer, date and credentials.
- Identify whether a certification is completed or ongoing.
- Do not classify every course as a completed certification.

PUBLICATIONS:
- Identify research papers, articles and published work.
- Recognize publications even when they appear under
  Achievements, Research or another combined heading.

ACHIEVEMENTS:
- Extract hackathon results, awards, rankings and recognitions.
- Preserve organization, date and relevant descriptions.
- Do not classify achievements as certifications.

ADDITIONAL INFORMATION:
Capture relevant information that does not fit the
predefined categories.

EXPERIENCE:
Estimate total professional experience only when sufficient
employment dates are available.
Do not count academic projects as employment experience.
Return null if reliable estimation is not possible.

OUTPUT REQUIREMENTS:
- Return valid JSON only.
- Do not include Markdown code fences.
- Use the exact field names and data types below.
- Do not add explanatory text outside the JSON.

EXPECTED JSON STRUCTURE:

{{
    "full_name": null,
    "email": null,
    "phone": null,
    "location": null,

    "linkedin_url": null,
    "github_url": null,
    "portfolio_url": null,

    "professional_summary": null,
    "total_experience_years": null,

    "skills": [
        {{
            "category": null,
            "skills": []
        }}
    ],

    "education": [
        {{
            "institution": null,
            "degree": null,
            "field_of_study": null,
            "start_date": null,
            "end_date": null,
            "grade": null,
            "location": null,
            "description": null
        }}
    ],

    "work_experience": [
        {{
            "company": null,
            "job_title": null,
            "employment_type": null,
            "location": null,
            "start_date": null,
            "end_date": null,
            "responsibilities": []
        }}
    ],

    "projects": [
        {{
            "name": null,
            "description": null,
            "technologies": [],
            "url": null
        }}
    ],

    "certifications": [
        {{
            "name": null,
            "issuer": null,
            "date": null,
            "status": null,
            "credential_id": null,
            "credential_url": null
        }}
    ],

    "publications": [
        {{
            "title": null,
            "authors": [],
            "publisher": null,
            "date": null,
            "url": null,
            "description": null
        }}
    ],

    "achievements": [
        {{
            "title": null,
            "organization": null,
            "date": null,
            "description": null
        }}
    ],

    "languages": [],

    "additional_information": [
        {{
            "section": null,
            "content": null
        }}
    ]
}}

If a section contains no information, return an empty array.

RESUME TEXT:
\"\"\"
{resume_text}
\"\"\"
"""


def clean_json_response(response: str) -> str:
    """
    Remove Markdown code fences if Gemini includes them.
    """

    response = response.strip()

    response = re.sub(
        r"^```(?:json)?\s*",
        "",
        response,
        flags=re.IGNORECASE,
    )

    response = re.sub(r"\s*```$", "", response)

    return response.strip()

def normalize_text(value) -> str | None:
    """Convert text or a list of text items into a string."""

    if value is None:
        return None

    if isinstance(value, str):
        return value.strip() or None

    if isinstance(value, list):
        items = [normalize_text(item) for item in value]
        return "\n".join(item for item in items if item) or None

    if isinstance(value, dict):
        return json.dumps(value, ensure_ascii=False)

    return str(value)


def normalize_string_list(value) -> list[str]:
    """Convert different list formats into a list of strings."""

    if value is None:
        return []

    if not isinstance(value, list):
        value = [value]

    result = []

    for item in value:
        text = normalize_text(item)

        if text:
            result.append(text)

    return result

def extract_profile_urls(resume_text: str, embedded_links: list[str] = None) -> dict:
    url_pattern = r"https?://[^\s<>\"']+|www\.[^\s<>\"']+"

    text_urls = re.findall(url_pattern, resume_text, re.IGNORECASE)

    all_urls = text_urls + (embedded_links or [])

    result = {
        "linkedin_url": None,
        "github_url": None,
        "portfolio_url": None,
    }

    for url in all_urls:
        url = url.rstrip(".,;:!?)\]}")
        normalized_url = url.lower()

        if "linkedin.com/" in normalized_url:
            result["linkedin_url"] = url

        elif "github.com/" in normalized_url:
            result["github_url"] = url

    return result

def generate_warnings(
    resume_text: str,
    candidate: CandidateProfile,
) -> list[str]:
    """
    Generate warnings based on missing or potentially
    incomplete information in the resume.
    """

    warnings = []
    resume_lower = resume_text.lower()

    # Profile URL checks
    if not candidate.linkedin_url:
        if "linkedin.com" in resume_lower:
            warnings.append(
                "LinkedIn URL was present but could not be extracted."
            )
        else:
            warnings.append(
                "No LinkedIn profile provided in the resume."
            )

    if not candidate.github_url:
        if "github.com" in resume_lower:
            warnings.append(
                "GitHub URL was present but could not be extracted."
            )
        else:
            warnings.append(
                "No GitHub profile provided in the resume."
            )

    if not candidate.portfolio_url:
        if "portfolio" in resume_lower or "website" in resume_lower:
            warnings.append(
                "A portfolio or website was mentioned but its URL "
                "could not be extracted."
            )
        else:
            warnings.append(
                "No portfolio website provided in the resume."
            )

    # Contact information checks
    if not candidate.email and "@" in resume_text:
        warnings.append(
            "An email address may be present but was not extracted."
        )

    # Education checks
    education_keywords = [
        "education",
        "academic qualification",
        "academic background",
    ]

    if (
        any(keyword in resume_lower for keyword in education_keywords)
        and not candidate.education
    ):
        warnings.append(
            "Education information may be present but was not extracted."
        )

    return warnings


def normalize_candidate_data(data: dict) -> dict:
    """
    Normalize Gemini's response before Pydantic validation.
    """

    if not isinstance(data, dict):
        raise ValueError("Gemini returned an invalid candidate object.")

    data = data.copy()

    # Normalize categorized skills
    normalized_skills = []

    for skill in data.get("skills", []):
        if isinstance(skill, str):
            normalized_skills.append({
                "category": "Other",
                "skills": [skill]
            })

        elif isinstance(skill, dict):
            normalized_skills.append({
                "category": normalize_text(skill.get("category"))
                    or normalize_text(skill.get("name"))
                    or "Other",
                "skills": normalize_string_list(
                    skill.get("skills", skill.get("items", []))
                )
            })

    data["skills"] = normalized_skills

        # Normalize projects
    normalized_projects = []

    for project in data.get("projects", []):
        if not isinstance(project, dict):
            continue

        project = project.copy()

        project["name"] = normalize_text(project.get("name"))

        project["description"] = normalize_text(
            project.get("description")
        )

        project["technologies"] = normalize_string_list(
            project.get("technologies")
        )

        project["url"] = normalize_text(project.get("url")) or None

        normalized_projects.append(project)

    data["projects"] = normalized_projects

    # Normalize certifications
    normalized_certifications = []

    for certification in data.get("certifications", []):
        if isinstance(certification, str):
            certification = {"name": certification}

        if isinstance(certification, dict):
            certification = certification.copy()

            certification["name"] = (
                certification.get("name")
                or certification.get("title")
                or certification.get("certification")
            )

            certification["issuer"] = (
                certification.get("issuer")
                or certification.get("organization")
                or certification.get("provider")
            )

            normalized_certifications.append(certification)

    data["certifications"] = normalized_certifications

    # Normalize publications
    normalized_publications = []

    for publication in data.get("publications", []):
        if isinstance(publication, str):
            publication = {"title": publication}

        if isinstance(publication, dict):
            publication = publication.copy()
            publication["authors"] = normalize_string_list(
                publication.get("authors")
            )
            normalized_publications.append(publication)

    data["publications"] = normalized_publications

    # Normalize achievements
    normalized_achievements = []

    for achievement in data.get("achievements", []):
        if isinstance(achievement, str):
            achievement = {"title": achievement}

        if isinstance(achievement, dict):
            normalized_achievements.append(achievement)

    data["achievements"] = normalized_achievements

    # Normalize remaining list fields
    data["languages"] = normalize_string_list(
        data.get("languages")
    )

    # Normalize additional information
    additional_info = []

    for item in data.get("additional_information", []):
        if isinstance(item, str):
            item = {
                "section": "Additional Information",
                "content": item
            }

        if isinstance(item, dict):
            additional_info.append(item)

    data["additional_information"] = additional_info

    return data


async def process_resume_text(
    extracted_text: str,
    filename: str,
    embedded_links: list[str] = None,
) -> ResumeParseResponse:
    """
    Process extracted resume text using Gemini and return
    a validated candidate profile.
    """

    if not extracted_text or not extracted_text.strip():
        raise ValueError("Resume text cannot be empty.")

    normalized_text = normalize_whitespace(extracted_text)

    if not normalized_text:
        raise ValueError("No usable text found in the resume.")

    # Step 1: Initialize LLM provider
    provider = get_llm_provider()

    # Step 2: Build Gemini prompt
    prompt = build_resume_prompt(normalized_text)
    print("Resume characters:", len(normalized_text))
    print("Prompt characters:", len(prompt))
    with open("debug_resume_prompt.txt", "w", encoding="utf-8") as file:
        file.write(prompt)

    start_time = time.perf_counter()

    # Step 3: Generate response
    response = await provider.generate(
        prompt,
        config={
            "response_mime_type": "application/json",
        },
    )

    # Step 4: Clean Gemini response
    cleaned_response = clean_json_response(response)

    print(
    "Gemini processing time:",
    round(time.perf_counter() - start_time, 2),
    "seconds"
)

    # Step 5: Convert JSON response into Python dictionary
    try:
        candidate_data = json.loads(cleaned_response)

    except json.JSONDecodeError as exc:
        raise RuntimeError(
            "Gemini returned an invalid JSON response."
        ) from exc

    # Step 6: Normalize Gemini's inconsistent data formats
    candidate_data = normalize_candidate_data(candidate_data)

    # Extract profile URLs directly from resume text
    profile_urls = extract_profile_urls(normalized_text, embedded_links)

    # Merge detected URLs with Gemini's extracted information
    for field, url in profile_urls.items():
        if url and not candidate_data.get(field):
            candidate_data[field] = url

    # Step 7: Validate normalized data using Pydantic
    try:
        candidate = CandidateProfile.model_validate(candidate_data)

    except ValidationError as exc:
        errors = exc.errors(include_input=False)

        raise RuntimeError(
            f"Gemini response schema validation failed: {errors}"
        ) from exc

    # Step 8: Return structured candidate profile
    warnings = generate_warnings(
    resume_text=normalized_text,
    candidate=candidate,
    )

    return ResumeParseResponse(
        success=True,
        filename=filename,
        candidate=candidate,
        warnings=warnings,
    )