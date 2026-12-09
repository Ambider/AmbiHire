"""
Request/response contracts for Interview kit generation.
Refine these schemas with the Spring Boot owner when integration workflows are agreed.
"""
from pydantic import BaseModel, Field


class InterviewKitRequest(BaseModel):
    # TODO: Replace this placeholder with the real, feature-specific input contract.
    text: str = Field(..., description="Temporary placeholder input; define the final schema.")
