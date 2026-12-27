from typing import Optional
from pydantic import BaseModel, ConfigDict, Field
from app.modules.resume_parser.schemas import CandidateProfile


class SemanticSearchRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    query: str
    candidates: list[CandidateProfile]


class CandidateSearchResult(BaseModel):
    candidate_name: Optional[str] = None
    relevance_score: float = Field(ge=0, le=100)
    matching_skills: list[str] = Field(default_factory=list)
    explanation: str


class SemanticSearchResponse(BaseModel):
    success: bool
    results: list[CandidateSearchResult] = Field(default_factory=list)
    warnings: list[str] = Field(default_factory=list)


class TalentRediscoveryRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    job_title: str
    required_skills: list[str] = Field(default_factory=list)
    candidates: list[CandidateProfile]


class TalentRediscoveryResponse(BaseModel):
    success: bool
    results: list[CandidateSearchResult] = Field(default_factory=list)
    warnings: list[str] = Field(default_factory=list)