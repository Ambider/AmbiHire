"""
API routes for Semantic candidate search.
Keep HTTP concerns here; delegate processing to service.py.
"""
from fastapi import APIRouter

from app.modules.semantic_search.schemas import SemanticSearchRequest
from app.modules.semantic_search.service import process

router = APIRouter()


@router.post("/query")
async def run_semantic_search(payload: SemanticSearchRequest):
    return await process(payload)
