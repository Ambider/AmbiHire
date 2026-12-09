"""
API routes for Candidate-job matching.
Keep HTTP concerns here; delegate processing to service.py.
"""
from fastapi import APIRouter

from app.modules.candidate_matching.schemas import CandidateMatchingRequest
from app.modules.candidate_matching.service import process

router = APIRouter()


@router.post("/score")
async def run_candidate_matching(payload: CandidateMatchingRequest):
    return await process(payload)
