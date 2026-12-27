from fastapi import APIRouter, HTTPException

from app.modules.recruitment_analytics.schemas import (
    RecruitmentAnalyticsRequest,
    RecruitmentAnalyticsResponse,
    AnomalyDetectionRequest,
    AnomalyDetectionResponse,
)

from app.modules.recruitment_analytics.service import (
    generate_recruitment_analytics,
    analyze_recruitment_anomalies,
)


router = APIRouter()


@router.get("/health")
async def health_check():
    return {
        "module": "recruitment-analytics",
        "status": "available",
        "features": [
            "recruitment-analytics",
            "anomaly-detection"
        ]
    }


@router.post("/analyze", response_model=RecruitmentAnalyticsResponse)
async def recruitment_analytics_endpoint(request: RecruitmentAnalyticsRequest):
    try:
        return await generate_recruitment_analytics(request)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))
    except RuntimeError as exc:
        raise HTTPException(status_code=502, detail=str(exc))


@router.post("/detect-anomalies", response_model=AnomalyDetectionResponse)
async def anomaly_detection_endpoint(request: AnomalyDetectionRequest):
    try:
        return await analyze_recruitment_anomalies(request)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))
    except RuntimeError as exc:
        raise HTTPException(status_code=502, detail=str(exc))