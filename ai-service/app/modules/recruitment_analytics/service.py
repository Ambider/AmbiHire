"""Shared orchestration. Keep feature logic in the feature-specific files and make it independently testable."""
from app.modules.recruitment_analytics.schemas import (
    RecruitmentAnalyticsRequest,
    RecruitmentAnalyticsResponse,
    AnomalyDetectionRequest,
    AnomalyDetectionResponse,
)

from app.modules.recruitment_analytics.analytics import analyze_recruitment_metrics
from app.modules.recruitment_analytics.anomaly_detection import detect_recruitment_anomalies


async def generate_recruitment_analytics(
    request: RecruitmentAnalyticsRequest
) -> RecruitmentAnalyticsResponse:
    metrics = request.model_dump()
    return await analyze_recruitment_metrics(metrics)


async def analyze_recruitment_anomalies(
    request: AnomalyDetectionRequest
) -> AnomalyDetectionResponse:
    metrics = request.model_dump()
    return await detect_recruitment_anomalies(metrics)