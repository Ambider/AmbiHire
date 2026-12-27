from fastapi import APIRouter, HTTPException

from app.modules.job_management.schemas import (
    JDGenerationRequest,
    JDGenerationResponse,
)

from app.modules.job_management.service import create_job_description

router = APIRouter()


@router.get("/health")
async def health_check():
    return {
        "module": "job-management",
        "status": "available",
        "features": ["jd-generation"]
    }


@router.post("/generate-jd", response_model=JDGenerationResponse)
async def generate_jd_endpoint(request: JDGenerationRequest):
    try:
        return await create_job_description(request)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))
    except RuntimeError as exc:
        raise HTTPException(status_code=502, detail=str(exc))