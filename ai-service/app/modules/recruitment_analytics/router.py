"""
API routes for Recruitment analytics assistant.
Keep HTTP concerns here; delegate processing to service.py.
"""
from fastapi import APIRouter

from app.modules.recruitment_analytics.schemas import RecruitmentAnalyticsRequest
from app.modules.recruitment_analytics.service import process

router = APIRouter()


@router.post("/ask")
async def run_recruitment_analytics(payload: RecruitmentAnalyticsRequest):
    return await process(payload)
