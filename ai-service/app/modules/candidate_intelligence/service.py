"""Shared orchestration. Keep feature logic in the feature-specific files and make it independently testable."""
from app.modules.candidate_intelligence.schemas import (
    SkillExtractionRequest,
    SkillExtractionResponse,
)

from app.modules.candidate_intelligence.skill_extraction import (
    extract_skills,
)

from app.modules.candidate_intelligence.schemas import (
    SkillExtractionRequest,
    SkillExtractionResponse,
    CandidateSummaryRequest,
    CandidateSummaryResponse,
)

from app.modules.candidate_intelligence.skill_extraction import extract_skills
from app.modules.candidate_intelligence.candidate_summary import generate_candidate_summary


async def extract_candidate_skills(
    request: SkillExtractionRequest,
) -> SkillExtractionResponse:
    return await extract_skills(request.candidate)


async def summarize_candidate(
    request: CandidateSummaryRequest,
) -> CandidateSummaryResponse:
    return await generate_candidate_summary(request.candidate)


async def extract_candidate_skills(
    request: SkillExtractionRequest,
) -> SkillExtractionResponse:
    """
    Process a candidate profile and return extracted skills.
    """

    result = await extract_skills(request.candidate)

    return result