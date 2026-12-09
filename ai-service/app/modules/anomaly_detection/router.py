"""
API routes for Duplicate and anomaly flags.
Keep HTTP concerns here; delegate processing to service.py.
"""
from fastapi import APIRouter

from app.modules.anomaly_detection.schemas import AnomalyDetectionRequest
from app.modules.anomaly_detection.service import process

router = APIRouter()


@router.post("/detect")
async def run_anomaly_detection(payload: AnomalyDetectionRequest):
    return await process(payload)
