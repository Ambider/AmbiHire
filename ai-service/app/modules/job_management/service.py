"""Shared orchestration. Keep feature logic in the feature-specific files and make it independently testable."""
from app.modules.job_management.schemas import (
    JDGenerationRequest,
    JDGenerationResponse,
)

from app.modules.job_management.jd_generator import generate_job_description


async def create_job_description(
    request: JDGenerationRequest,
) -> JDGenerationResponse:

    job_details = request.model_dump(exclude_none=True)

    return await generate_job_description(job_details)