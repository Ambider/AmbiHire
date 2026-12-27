"""Evaluate candidate suitability against job requirements with explainable evidence."""
import json

from app.shared.llm.factory import get_llm_provider
from app.modules.candidate_evaluation.schemas import CandidateMatchingResponse
from app.modules.candidate_discovery.semantic_search import parse_llm_json


PROMPT = """You are an expert AI recruitment evaluator.

Evaluate how well a candidate matches a specific job opportunity.

Return ONLY valid JSON in this format:
{
    "success": true,
    "candidate_name": "",
    "job_title": "",
    "match_score": 0,
    "matching_skills": [],
    "missing_skills": [],
    "strengths": [],
    "gaps": [],
    "recommendation": "",
    "explanation": "",
    "warnings": []
}

Evaluation rules:
- Compare the candidate's skills, projects, education, and work experience against the job requirements.
- Give greater importance to required skills than preferred skills.
- Consider practical project experience and professional experience.
- Do not assume a candidate knows a skill without supporting evidence.
- Identify missing required skills accurately.
- Give a balanced score between 0 and 100.
- Explain the score with evidence from the candidate profile.
- Recommendation should be one of: Strong Match, Potential Match, or Not Recommended.
- Do not invent qualifications or experience.
- Return valid JSON only.

Candidate Profile and Job Details:
"""


async def evaluate_candidate(candidate, job_details: dict) -> CandidateMatchingResponse:
    provider = get_llm_provider()

    candidate_data = candidate.model_dump(
        mode="json",
        exclude_none=True
    )

    input_data = {
        "candidate": candidate_data,
        "job": job_details
    }

    prompt = PROMPT + json.dumps(input_data, indent=2)

    response = await provider.generate(prompt)
    result = parse_llm_json(response)

    return CandidateMatchingResponse.model_validate(result)