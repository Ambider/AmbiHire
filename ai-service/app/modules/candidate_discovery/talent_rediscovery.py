"""Find previously registered candidates for new opportunities; reuse search infrastructure."""
import json

from app.shared.llm.factory import get_llm_provider
from app.modules.candidate_discovery.schemas import (
    TalentRediscoveryResponse
)
from app.modules.candidate_discovery.semantic_search import parse_llm_json


PROMPT = """
You are an AI talent rediscovery assistant.

Identify previously available candidates who may be suitable
for a new job opportunity.

Return ONLY valid JSON:
{
    "success": true,
    "results": [
        {
            "candidate_name": "",
            "relevance_score": 0,
            "matching_skills": [],
            "explanation": ""
        }
    ],
    "warnings": []
}

Rules:
1. Compare candidate profiles against the job title and required skills.
2. Consider related skills, projects, education and experience.
3. Do not invent qualifications or experience.
4. Score relevance from 0 to 100.
5. Sort candidates by relevance, highest first.
6. Return only reasonably relevant candidates.
7. Explain why each candidate may fit the opportunity.
8. Return an empty results list if nobody matches.
9. Return valid JSON only.

Job Details and Candidate Profiles:
"""


async def rediscover_candidates(
    job_title: str,
    required_skills: list[str],
    candidates: list
) -> TalentRediscoveryResponse:

    provider = get_llm_provider()

    candidate_data = [
        candidate.model_dump(mode="json", exclude_none=True)
        for candidate in candidates
    ]

    input_data = {
        "job_title": job_title,
        "required_skills": required_skills,
        "candidates": candidate_data
    }

    prompt = PROMPT + json.dumps(input_data, indent=2)

    response = await provider.generate(prompt)
    result = parse_llm_json(response)

    return TalentRediscoveryResponse.model_validate(result)