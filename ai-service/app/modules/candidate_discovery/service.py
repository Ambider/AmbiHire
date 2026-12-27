"""Shared orchestration. Keep feature logic in the feature-specific files and make it independently testable."""
from app.modules.candidate_discovery.schemas import (
    SemanticSearchRequest,
    SemanticSearchResponse,
    TalentRediscoveryRequest,
    TalentRediscoveryResponse,
)

from app.modules.candidate_discovery.semantic_search import perform_semantic_search
from app.modules.candidate_discovery.talent_rediscovery import rediscover_candidates


async def search_candidates(
    request: SemanticSearchRequest,
) -> SemanticSearchResponse:
    return await perform_semantic_search(
        request.query,
        request.candidates
    )


async def rediscover_candidate_profiles(
    request: TalentRediscoveryRequest,
) -> TalentRediscoveryResponse:
    return await rediscover_candidates(
        request.job_title,
        request.required_skills,
        request.candidates
    )