"""Generate role- and candidate-relevant interview questions."""
import json

from app.shared.llm.factory import get_llm_provider
from app.modules.candidate_evaluation.schemas import InterviewKitResponse
from app.modules.candidate_discovery.semantic_search import parse_llm_json


PROMPT = """You are an expert technical recruitment interviewer.

Generate a tailored interview kit for the given candidate and job opportunity.

Return ONLY valid JSON in this format:
{
    "success": true,
    "candidate_name": "",
    "job_title": "",
    "questions": [
        {
            "category": "",
            "question": "",
            "evaluation_criteria": []
        }
    ],
    "warnings": []
}

Rules:
- Generate 8 to 10 relevant interview questions.
- Tailor questions to the candidate's actual skills, projects, education, and experience.
- Cover technical knowledge, practical experience, problem-solving, and role-specific skills.
- Include questions that verify the candidate's claimed experience.
- Include scenario-based questions where appropriate.
- Avoid generic questions that could apply to any candidate.
- Do not assume skills or experience not supported by the profile.
- Provide clear evaluation criteria for every question.
- Use focus areas supplied in the request when available.
- Return valid JSON only.

Candidate Profile and Job Details:
"""


async def generate_interview_kit(
    candidate,
    job_title: str,
    job_description: str,
    focus_areas: list[str]
) -> InterviewKitResponse:

    provider = get_llm_provider()

    candidate_data = candidate.model_dump(
        mode="json",
        exclude_none=True
    )

    input_data = {
        "candidate": candidate_data,
        "job_title": job_title,
        "job_description": job_description,
        "focus_areas": focus_areas
    }

    prompt = PROMPT + json.dumps(input_data, indent=2)

    response = await provider.generate(prompt)
    result = parse_llm_json(response)

    return InterviewKitResponse.model_validate(result)