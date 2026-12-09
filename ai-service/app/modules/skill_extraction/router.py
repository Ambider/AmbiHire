"""
API routes for Skill extraction.
Keep HTTP concerns here; delegate processing to service.py.
"""
from fastapi import APIRouter

from app.modules.skill_extraction.schemas import SkillExtractionRequest
from app.modules.skill_extraction.service import process

router = APIRouter()


@router.post("/extract")
async def run_skill_extraction(payload: SkillExtractionRequest):
    return await process(payload)
