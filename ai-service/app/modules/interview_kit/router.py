"""
API routes for Interview kit generation.
Keep HTTP concerns here; delegate processing to service.py.
"""
from fastapi import APIRouter

from app.modules.interview_kit.schemas import InterviewKitRequest
from app.modules.interview_kit.service import process

router = APIRouter()


@router.post("/generate")
async def run_interview_kit(payload: InterviewKitRequest):
    return await process(payload)
