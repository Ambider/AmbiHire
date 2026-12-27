"""Semantic search over stored candidate profiles."""
import json
import re

from app.shared.llm.factory import get_llm_provider
from app.modules.candidate_discovery.schemas import SemanticSearchResponse


PROMPT = """
You are an AI recruitment search assistant.

Find candidates relevant to the supplied natural-language query.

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
1. Evaluate skills, projects, education and work experience.
2. Understand related skills and equivalent terminology.
3. Do not invent candidate qualifications.
4. Score relevance from 0 to 100.
5. Sort results by relevance, highest first.
6. Include only reasonably relevant candidates.
7. Explain why each candidate matches.
8. If no candidates match, return an empty results list.
9. Return valid JSON only.

Search Query and Candidate Profiles:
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


async def perform_semantic_search(query: str, candidates: list) -> SemanticSearchResponse:
    provider = get_llm_provider()

    candidate_data = [
        candidate.model_dump(mode="json", exclude_none=True)
        for candidate in candidates
    ]

    input_data = {
        "query": query,
        "candidates": candidate_data
    }

    prompt = PROMPT + json.dumps(input_data, indent=2)

    response = await provider.generate(prompt)
    result = parse_llm_json(response)

    return SemanticSearchResponse.model_validate(result)