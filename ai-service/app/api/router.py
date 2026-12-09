from fastapi import APIRouter

from app.modules.resume_parser.router import router as resume_parser_router
from app.modules.skill_extraction.router import router as skill_extraction_router
from app.modules.candidate_matching.router import router as candidate_matching_router
from app.modules.jd_generator.router import router as jd_generator_router
from app.modules.candidate_summary.router import router as candidate_summary_router
from app.modules.interview_kit.router import router as interview_kit_router
from app.modules.semantic_search.router import router as semantic_search_router
from app.modules.recruitment_analytics.router import router as recruitment_analytics_router
from app.modules.talent_rediscovery.router import router as talent_rediscovery_router
from app.modules.anomaly_detection.router import router as anomaly_detection_router

api_router = APIRouter()

api_router.include_router(resume_parser_router, prefix="/resume", tags=["resume-parser"])
api_router.include_router(skill_extraction_router, prefix="/skills", tags=["skill-extraction"])
api_router.include_router(candidate_matching_router, prefix="/matching", tags=["candidate-matching"])
api_router.include_router(jd_generator_router, prefix="/jd", tags=["job-description-generator"])
api_router.include_router(candidate_summary_router, prefix="/candidates", tags=["candidate-summary"])
api_router.include_router(interview_kit_router, prefix="/interview-kit", tags=["interview-kit"])
api_router.include_router(semantic_search_router, prefix="/search", tags=["semantic-search"])
api_router.include_router(recruitment_analytics_router, prefix="/analytics", tags=["recruitment-analytics"])
api_router.include_router(talent_rediscovery_router, prefix="/talent-rediscovery", tags=["talent-rediscovery"])
api_router.include_router(anomaly_detection_router, prefix="/anomalies", tags=["duplicate-anomaly-detection"])
