"""
API routes for Candidate summary.
Keep HTTP concerns here; delegate processing to service.py.
"""
from fastapi import APIRouter

from app.modules.candidate_summary.schemas import CandidateSummaryRequest
from app.modules.candidate_summary.service import process

router = APIRouter()


@router.post("/summarize")
async def run_candidate_summary(payload: CandidateSummaryRequest):
    return await process(payload)
