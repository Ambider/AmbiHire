from typing import Optional
from pydantic import BaseModel, ConfigDict, Field
from app.modules.resume_parser.schemas import CandidateProfile


class CandidateMatchingRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    candidate: CandidateProfile
    job_title: str
    job_description: str
    required_skills: list[str] = Field(default_factory=list)
    preferred_skills: list[str] = Field(default_factory=list)


class CandidateMatchingResponse(BaseModel):
    success: bool
    candidate_name: Optional[str] = None
    job_title: str
    match_score: float = Field(ge=0, le=100)
    matching_skills: list[str] = Field(default_factory=list)
    missing_skills: list[str] = Field(default_factory=list)
    strengths: list[str] = Field(default_factory=list)
    gaps: list[str] = Field(default_factory=list)
    recommendation: str
    explanation: str
    warnings: list[str] = Field(default_factory=list)


class InterviewKitRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    candidate: CandidateProfile
    job_title: str
    job_description: str
    focus_areas: list[str] = Field(default_factory=list)


class InterviewQuestion(BaseModel):
    category: str
    question: str
    evaluation_criteria: list[str] = Field(default_factory=list)


class InterviewKitResponse(BaseModel):
    success: bool
    candidate_name: Optional[str] = None
    job_title: str
    questions: list[InterviewQuestion] = Field(default_factory=list)
    warnings: list[str] = Field(default_factory=list)