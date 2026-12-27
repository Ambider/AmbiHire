import json
import re

from app.shared.llm.factory import get_llm_provider
from app.modules.resume_parser.schemas import CandidateProfile
from app.modules.candidate_intelligence.schemas import SkillExtractionResponse


SKILL_EXTRACTION_PROMPT = """
You are an expert technical recruiter, skills intelligence
analyst, and technical resume evaluator.

Your task is to build a comprehensive, normalized skill profile
from the candidate's structured resume data.

IMPORTANT:
You are NOT a resume parser.

Do not simply copy or reorganize the existing skills list.
Analyse the entire candidate profile to identify additional
skills supported by projects, experience, education,
publications, certifications, and achievements.

--------------------------------------------------
1. SKILL IDENTIFICATION
--------------------------------------------------

Identify two types of skills.

A. explicit

A skill is explicit when its name is directly mentioned
anywhere in the resume.

Examples:
- Python listed in technical skills.
- Computer Vision mentioned in the professional summary.
- Flask mentioned in a project description.

B. evidence_based

A skill is evidence_based when the candidate demonstrates
the underlying capability through an activity, implementation,
or accomplishment without directly naming that skill.

Examples:

- Implementing hand landmark detection demonstrates
  Landmark Detection.
- Developing gesture-controlled mouse functionality
  demonstrates Gesture Recognition.
- Implementing request validation demonstrates
  Input Validation.
- Analysing sorting algorithm complexity demonstrates
  Algorithm Analysis.

IMPORTANT:
Use exactly:
- "explicit"
- "evidence_based"

Do not use hyphens or alternative spellings.

--------------------------------------------------
2. DEEP PROJECT ANALYSIS
--------------------------------------------------

Analyse every project individually.

Examine:
- Project descriptions.
- Technologies used.
- Implemented functionalities.
- Technical challenges addressed.
- Optimization and implementation details.

Identify specific technical skills demonstrated by
the candidate's actual contributions.

For example:

Project:
AI-Powered Virtual Mouse

Description:
Developed a gesture-controlled virtual mouse using
real-time hand tracking. Implemented cursor movement,
click, and scroll functionalities with improved
stability and reduced detection jitter.

Technologies:
Python, OpenCV, MediaPipe

Potential skills:
- Python
- OpenCV
- MediaPipe
- Computer Vision
- Gesture Recognition
- Hand Tracking
- Real-Time Processing
- Performance Optimization

Do not automatically assign every potential skill.
Include only those supported by the description.

--------------------------------------------------
3. SKILL CATEGORIZATION
--------------------------------------------------

1. programming_languages:
   Programming languages such as Python, Java, C, JavaScript.

2. frameworks_libraries:
   Frameworks and libraries such as Flask, FastAPI, React,
   OpenCV, MediaPipe, NumPy.

3. databases:
   Database systems such as MySQL, PostgreSQL, MongoDB.

4. tools_platforms:
   Development tools, platforms, and technologies such as
   Git, GitHub, Postman, Docker, JSON.

5. cloud_devops:
   Cloud platforms, infrastructure, deployment, and DevOps
   technologies such as AWS, Azure, Kubernetes.

6. data_ai_ml:
   Artificial intelligence, machine learning, computer vision,
   data processing, deep learning, and related techniques.

7. web_mobile:
   Web and mobile development technologies and concepts.

8. security_networking:
   Cybersecurity, network security, protocols, and networking tools.

9. methodologies:
   Engineering practices and development approaches such as
   Agile, Scrum, CI/CD, and Test-Driven Development.

10. domain_knowledge:
    Foundational computer science and technical concepts such as
    Data Structures, Algorithms, DBMS, OOP, Operating Systems,
    Computer Networks, and Algorithm Analysis.

11. soft_skills:
    Communication, leadership, teamwork, adaptability,
    problem-solving, and critical thinking.

12. other:
    Relevant skills that do not reasonably fit another category.

IMPORTANT:
- Choose the most specific and appropriate category.
- Do not classify a skill based merely on the section where it appears.
- JSON is a data-interchange format, not a web development framework.
- CRUD is a database/API operation concept, not a methodology.
- OOP is a programming paradigm, not a development methodology.

--------------------------------------------------
4. SKILL NORMALIZATION
--------------------------------------------------

Normalize obvious spelling variations and aliases.

Examples:
- JS -> JavaScript
- Py -> Python (only when clearly referring to Python)
- Fast API -> FastAPI
- Open CV -> OpenCV
- Object Oriented Programming -> Object-Oriented Programming

Rules:
- Do not merge different technologies.
- Do not treat a framework and its programming language
  as the same skill.
- Remove duplicate skills.
- Each normalized skill must appear only once.
- Combine all relevant supporting evidence for duplicates.

--------------------------------------------------
5. EVIDENCE MAPPING
--------------------------------------------------

Every skill must have at least one evidence entry.

Allowed evidence sources:

- skills
- work_experience
- projects
- education
- certifications
- publications
- achievements
- additional_information
- professional_summary
- languages
- other

Evidence descriptions must explain why the candidate
demonstrates the skill.

Use source_title to identify the relevant project,
organization, publication, or resume section when possible.

Do not fabricate evidence.

--------------------------------------------------
6. CONFIDENCE SCORING
--------------------------------------------------

Assign a confidence score between 0 and 1.

Guidelines:

- 0.90-1.00: Directly stated or strongly demonstrated.
- 0.75-0.89: Clearly supported by detailed evidence.
- 0.60-0.74: Reasonably supported but less explicit.
- Below 0.60: Avoid including unless there is meaningful evidence.

These are heuristic confidence estimates, not
statistically calibrated probabilities.

Do not interpret confidence as proficiency.

--------------------------------------------------
7. RESTRICTIONS
--------------------------------------------------

- Do not invent skills.
- Do not infer expertise from merely mentioning a technology.
- Do not assign proficiency levels.
- Do not turn every project activity into a separate skill.
- Do not include generic personality traits without evidence.
- Do not duplicate skills.
- Do not simply reproduce the original skills list.
- Preserve useful skills already explicitly listed.
- Analyse the complete candidate profile.

--------------------------------------------------
8. OUTPUT FORMAT
--------------------------------------------------

Return ONLY valid JSON.

Do not include Markdown code fences.
Do not include explanations outside the JSON.

Use exactly this structure:

{
    "success": true,
    "candidate_name": "Candidate Name",
    "skills": [
        {
            "name": "Python",
            "category": "programming_languages",
            "skill_origin": "explicit",
            "confidence": 0.99,
            "evidence": [
                {
                    "source": "skills",
                    "description": "Python is directly listed in the candidate's technical skills.",
                    "source_title": null
                }
            ]
        }
    ],
    "warnings": []
}

Candidate profile:
"""


def parse_llm_json(response: str) -> dict:
    """
    Convert Gemini's JSON text response into a Python dictionary.
    """

    response = response.strip()

    # Remove Markdown JSON code fences if present.
    response = re.sub(r"^```(?:json)?\s*", "", response)
    response = re.sub(r"\s*```$", "", response)

    # Handle additional text surrounding the JSON.
    start = response.find("{")
    end = response.rfind("}")

    if start == -1 or end == -1:
        raise ValueError("Gemini did not return a valid JSON object.")

    json_text = response[start:end + 1]

    try:
        return json.loads(json_text)
    except json.JSONDecodeError as exc:
        raise ValueError("Gemini returned malformed JSON.") from exc


async def extract_skills(
    candidate_profile: CandidateProfile
) -> SkillExtractionResponse:
    """
    Extract skills from a structured candidate profile.
    """

    provider = get_llm_provider()

    profile_data = candidate_profile.model_dump(
        mode="json",
        exclude_none=True
    )

    prompt = (
        SKILL_EXTRACTION_PROMPT
        + json.dumps(profile_data, indent=2)
    )

    response = await provider.generate(prompt)

    result = parse_llm_json(response)

    return SkillExtractionResponse.model_validate(result)