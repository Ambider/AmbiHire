import json

from app.shared.llm.factory import get_llm_provider
from app.modules.recruitment_analytics.schemas import RecruitmentAnalyticsResponse
from app.modules.candidate_discovery.semantic_search import parse_llm_json


PROMPT = """You are an expert recruitment analytics assistant.

Analyze the supplied recruitment metrics and generate useful insights.

Return ONLY valid JSON:
{
    "success": true,
    "total_applications": 0,
    "total_hired": 0,
    "screening_rate": 0,
    "shortlisting_rate": 0,
    "interview_rate": 0,
    "hiring_rate": 0,
    "average_time_to_hire_days": null,
    "average_time_to_fill_days": null,
    "source_insights": [],
    "department_insights": [],
    "recommendations": [],
    "warnings": []
}

Rules:
- Calculate screening_rate = screened / applications * 100.
- Calculate shortlisting_rate = shortlisted / screened * 100.
- Calculate interview_rate = interviewed / shortlisted * 100.
- Calculate hiring_rate = hired / applications * 100.
- If a denominator is zero, return 0 for that rate.
- Preserve the supplied time metrics.
- Analyze recruitment source and department distributions.
- Provide actionable recommendations based on the data.
- Do not invent missing metrics or conclusions.
- Return valid JSON only.

Recruitment Metrics:
"""


async def analyze_recruitment_metrics(metrics: dict) -> RecruitmentAnalyticsResponse:
    provider = get_llm_provider()

    prompt = PROMPT + json.dumps(metrics, indent=2)

    response = await provider.generate(prompt)
    result = parse_llm_json(response)

    return RecruitmentAnalyticsResponse.model_validate(result)