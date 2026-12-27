from fastapi import APIRouter, HTTPException

from app.modules.candidate_intelligence.schemas import (
    SkillExtractionRequest,
    SkillExtractionResponse,
    CandidateSummaryRequest,
    CandidateSummaryResponse,
)

from app.modules.candidate_intelligence.service import (
    extract_candidate_skills,
    summarize_candidate,
)


router = APIRouter()


@router.get("/health")
async def health_check():
    return {
        "module": "candidate-intelligence",
        "status": "available",
        "features": [
            "skill-extraction",
            "candidate-summary"
        ]
    }


@router.post(
    "/extract-skills",
    response_model=SkillExtractionResponse
)
async def extract_skills_endpoint(
    request: SkillExtractionRequest
):
    try:
        return await extract_candidate_skills(request)

    except ValueError as exc:
        raise HTTPException(
            status_code=422,
            detail=str(exc)
        )

    except RuntimeError as exc:
        raise HTTPException(
            status_code=502,
            detail=str(exc)
        )

@router.post("/summarize", response_model=CandidateSummaryResponse)
async def candidate_summary_endpoint(request: CandidateSummaryRequest):
    try:
        return await summarize_candidate(request)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))
    except RuntimeError as exc:
        raise HTTPException(status_code=502, detail=str(exc))