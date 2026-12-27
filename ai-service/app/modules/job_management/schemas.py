from pydantic import BaseModel, ConfigDict, Field
from typing import Optional


class JDGenerationRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    job_title: str
    department: Optional[str] = None
    experience_required: str
    job_type: str
    location: Optional[str] = None
    required_skills: list[str] = Field(default_factory=list)
    preferred_skills: list[str] = Field(default_factory=list)
    additional_requirements: Optional[str] = None


class JDGenerationResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")

    success: bool
    job_title: str
    job_summary: str
    responsibilities: list[str]
    required_qualifications: list[str]
    preferred_skills: list[str]
    experience_expectations: str
    full_description: str
    warnings: list[str] = Field(default_factory=list)