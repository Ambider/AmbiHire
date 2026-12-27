"""Detect unusual patterns in recruitment data; an anomaly is not proof of misconduct."""
import json

from app.shared.llm.factory import get_llm_provider
from app.modules.recruitment_analytics.schemas import AnomalyDetectionResponse
from app.modules.candidate_discovery.semantic_search import parse_llm_json


PROMPT = """You are an expert recruitment analytics anomaly detection assistant.

Analyze current recruitment metrics against historical metrics and identify unusual patterns.

Return ONLY valid JSON:
{
    "success": true,
    "anomalies_detected": false,
    "anomalies": [
        {
            "metric": "",
            "observed_value": "",
            "severity": "low",
            "explanation": "",
            "suggested_action": ""
        }
    ],
    "warnings": []
}

Rules:
- Compare current metrics with historical metrics when available.
- Identify unusually high or low values and significant changes.
- Consider recruitment funnel drop-offs and hiring delays.
- Severity must be one of: low, medium, high, critical.
- Do not invent historical values or anomalies.
- If insufficient historical data exists, explain the limitation in warnings.
- Do not label ordinary variations as serious anomalies without evidence.
- anomalies_detected must reflect whether anomalies were actually identified.
- Return valid JSON only.

Current and Historical Recruitment Metrics:
"""


async def detect_recruitment_anomalies(metrics: dict) -> AnomalyDetectionResponse:
    provider = get_llm_provider()

    prompt = PROMPT + json.dumps(metrics, indent=2)

    response = await provider.generate(prompt)
    result = parse_llm_json(response)

    return AnomalyDetectionResponse.model_validate(result)