"""
Request/response contracts for Semantic candidate search.
Refine these schemas with the Spring Boot owner when integration workflows are agreed.
"""
from pydantic import BaseModel, Field


class SemanticSearchRequest(BaseModel):
    # TODO: Replace this placeholder with the real, feature-specific input contract.
    text: str = Field(..., description="Temporary placeholder input; define the final schema.")
