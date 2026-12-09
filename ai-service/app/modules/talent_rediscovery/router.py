"""
API routes for Talent rediscovery.
Keep HTTP concerns here; delegate processing to service.py.
"""
from fastapi import APIRouter

from app.modules.talent_rediscovery.schemas import TalentRediscoveryRequest
from app.modules.talent_rediscovery.service import process

router = APIRouter()


@router.post("/suggest")
async def run_talent_rediscovery(payload: TalentRediscoveryRequest):
    return await process(payload)
