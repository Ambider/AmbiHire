from fastapi import APIRouter

from app.modules.resume_parser.router import router as resume_parser_router

from app.modules.candidate_intelligence.router import router as candidate_intelligence_router
from app.modules.job_management.router import router as job_management_router
from app.modules.candidate_discovery.router import router as candidate_discovery_router
from app.modules.candidate_evaluation.router import router as candidate_evaluation_router
from app.modules.recruitment_analytics.router import router as recruitment_analytics_router


api_router = APIRouter()

# Resume Parser
api_router.include_router(
    resume_parser_router,
    prefix="/resume",
    tags=["resume-parser"]
)

# Candidate Intelligence
api_router.include_router(
    candidate_intelligence_router,
    prefix="/candidate-intelligence",
    tags=["candidate-intelligence"]
)

# Job Management
api_router.include_router(
    job_management_router,
    prefix="/job-management",
    tags=["job-management"]
)

# Candidate Discovery
api_router.include_router(
    candidate_discovery_router,
    prefix="/candidate-discovery",
    tags=["candidate-discovery"]
)

# Candidate Evaluation
api_router.include_router(
    candidate_evaluation_router,
    prefix="/candidate-evaluation",
    tags=["candidate-evaluation"]
)

# Recruitment Analytics
api_router.include_router(
    recruitment_analytics_router,
    prefix="/analytics",
    tags=["recruitment-analytics"]
)