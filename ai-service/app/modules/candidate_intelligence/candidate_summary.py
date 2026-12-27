"""Candidate summary: generate a concise, evidence-grounded overview from a structured candidate profile."""
import json
import re

from app.shared.llm.factory import get_llm_provider
from app.modules.resume_parser.schemas import CandidateProfile
from app.modules.candidate_intelligence.schemas import CandidateSummaryResponse


CANDIDATE_SUMMARY_PROMPT = """
You are an AI recruitment assistant.

Analyze the candidate's resume data and generate a structured professional summary.

Return ONLY valid JSON with these fields:
{
    "success": true,
    "candidate_name": "Candidate name",
    "professional_summary": "Professional overview",
    "key_strengths": [],
    "experience_highlights": [],
    "suitable_roles": [],
    "warnings": []
}

Rules:
1. Use only information present in the candidate profile.
2. Do not invent experience, skills, qualifications, or achievements.
3. Highlight relevant technical skills and practical experience.
4. Keep the professional summary concise and professional.
5. Suitable roles must be based on demonstrated skills and experience.
6. If information is missing, mention it in warnings.
7. Return valid JSON only.

Candidate Profile:
"""


def parse_llm_json(response: str) -> dict:
    response = response.strip()
    response = re.sub(r"^```(?:json)?\s*", "", response)
    response = re.sub(r"\s*```$", "", response)

    start = response.find("{")
    end = response.rfind("}")

    if start == -1 or end == -1:
        raise ValueError("Gemini did not return a valid JSON object.")

    try:
        return json.loads(response[start:end + 1])
    except json.JSONDecodeError as exc:
        raise ValueError("Gemini returned malformed JSON.") from exc


async def generate_candidate_summary(
    candidate_profile: CandidateProfile,
) -> CandidateSummaryResponse:

    provider = get_llm_provider()

    profile_data = candidate_profile.model_dump(
        mode="json",
        exclude_none=True
    )

    prompt = CANDIDATE_SUMMARY_PROMPT + json.dumps(
        profile_data,
        indent=2
    )

    response = await provider.generate(prompt)
    result = parse_llm_json(response)

    return CandidateSummaryResponse.model_validate(result)