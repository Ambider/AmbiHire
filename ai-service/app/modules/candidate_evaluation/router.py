from fastapi import APIRouter, HTTPException

from app.modules.candidate_evaluation.schemas import (
    CandidateMatchingRequest,
    CandidateMatchingResponse,
    InterviewKitRequest,
    InterviewKitResponse,
)

from app.modules.candidate_evaluation.service import (
    match_candidate,
    create_interview_kit,
)


router = APIRouter()


@router.get("/health")
async def health_check():
    return {
        "module": "candidate-evaluation",
        "status": "available",
        "features": [
            "candidate-matching",
            "interview-kit"
        ]
    }


@router.post("/match", response_model=CandidateMatchingResponse)
async def candidate_matching_endpoint(request: CandidateMatchingRequest):
    try:
        return await match_candidate(request)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))
    except RuntimeError as exc:
        raise HTTPException(status_code=502, detail=str(exc))


@router.post("/generate-interview-kit", response_model=InterviewKitResponse)
async def interview_kit_endpoint(request: InterviewKitRequest):
    try:
        return await create_interview_kit(request)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))
    except RuntimeError as exc:
        raise HTTPException(status_code=502, detail=str(exc))