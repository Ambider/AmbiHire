from fastapi import APIRouter, HTTPException

from app.modules.candidate_discovery.schemas import (
    SemanticSearchRequest,
    SemanticSearchResponse,
    TalentRediscoveryRequest,
    TalentRediscoveryResponse,
)

from app.modules.candidate_discovery.service import (
    search_candidates,
    rediscover_candidate_profiles,
)

router = APIRouter()


@router.get("/health")
async def health_check():
    return {
        "module": "candidate-discovery",
        "status": "available",
        "features": ["semantic-search", "talent-rediscovery"]
    }


@router.post("/semantic-search", response_model=SemanticSearchResponse)
async def semantic_search_endpoint(request: SemanticSearchRequest):
    try:
        return await search_candidates(request)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))
    except RuntimeError as exc:
        raise HTTPException(status_code=502, detail=str(exc))


@router.post("/talent-rediscovery", response_model=TalentRediscoveryResponse)
async def talent_rediscovery_endpoint(request: TalentRediscoveryRequest):
    try:
        return await rediscover_candidate_profiles(request)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))
    except RuntimeError as exc:
        raise HTTPException(status_code=502, detail=str(exc))