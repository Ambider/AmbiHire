"""Shared orchestration. Keep feature logic in the feature-specific files and make it independently testable."""
from app.modules.candidate_evaluation.schemas import (
    CandidateMatchingRequest,
    CandidateMatchingResponse,
    InterviewKitRequest,
    InterviewKitResponse,
)

from app.modules.candidate_evaluation.candidate_matching import evaluate_candidate
from app.modules.candidate_evaluation.interview_kit import generate_interview_kit


async def match_candidate(
    request: CandidateMatchingRequest
) -> CandidateMatchingResponse:
    job_details = {
        "job_title": request.job_title,
        "job_description": request.job_description,
        "required_skills": request.required_skills,
        "preferred_skills": request.preferred_skills,
    }

    return await evaluate_candidate(request.candidate, job_details)


async def create_interview_kit(
    request: InterviewKitRequest
) -> InterviewKitResponse:
    return await generate_interview_kit(
        candidate=request.candidate,
        job_title=request.job_title,
        job_description=request.job_description,
        focus_areas=request.focus_areas,
    )