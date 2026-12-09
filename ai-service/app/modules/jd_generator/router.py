"""
API routes for Job description generation.
Keep HTTP concerns here; delegate processing to service.py.
"""
from fastapi import APIRouter

from app.modules.jd_generator.schemas import JdGeneratorRequest
from app.modules.jd_generator.service import process

router = APIRouter()


@router.post("/generate")
async def run_jd_generator(payload: JdGeneratorRequest):
    return await process(payload)
