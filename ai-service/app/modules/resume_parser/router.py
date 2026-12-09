"""
API routes for Resume parsing.
Keep HTTP concerns here; delegate processing to service.py.
"""
from fastapi import APIRouter

from app.modules.resume_parser.schemas import ResumeParserRequest
from app.modules.resume_parser.service import process

router = APIRouter()


@router.post("/parse")
async def run_resume_parser(payload: ResumeParserRequest):
    return await process(payload)
