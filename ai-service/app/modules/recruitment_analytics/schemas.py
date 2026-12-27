from typing import Optional
from pydantic import BaseModel, ConfigDict, Field


class RecruitmentAnalyticsRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    total_applications: int = Field(ge=0)
    total_screened: int = Field(ge=0)
    total_shortlisted: int = Field(ge=0)
    total_interviewed: int = Field(ge=0)
    total_hired: int = Field(ge=0)
    average_time_to_hire_days: Optional[float] = Field(default=None, ge=0)
    average_time_to_fill_days: Optional[float] = Field(default=None, ge=0)
    recruitment_source_counts: dict[str, int] = Field(default_factory=dict)
    department_hiring_counts: dict[str, int] = Field(default_factory=dict)


class RecruitmentAnalyticsResponse(BaseModel):
    success: bool
    total_applications: int
    total_hired: int
    screening_rate: float
    shortlisting_rate: float
    interview_rate: float
    hiring_rate: float
    average_time_to_hire_days: Optional[float] = None
    average_time_to_fill_days: Optional[float] = None
    source_insights: list[str] = Field(default_factory=list)
    department_insights: list[str] = Field(default_factory=list)
    recommendations: list[str] = Field(default_factory=list)
    warnings: list[str] = Field(default_factory=list)


class AnomalyDetectionRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    total_applications: int = Field(ge=0)
    total_screened: int = Field(ge=0)
    total_shortlisted: int = Field(ge=0)
    total_interviewed: int = Field(ge=0)
    total_hired: int = Field(ge=0)
    average_time_to_hire_days: Optional[float] = Field(default=None, ge=0)
    historical_metrics: dict[str, float] = Field(default_factory=dict)


class RecruitmentAnomaly(BaseModel):
    metric: str
    observed_value: str
    severity: str
    explanation: str
    suggested_action: str


class AnomalyDetectionResponse(BaseModel):
    success: bool
    anomalies_detected: bool
    anomalies: list[RecruitmentAnomaly] = Field(default_factory=list)
    warnings: list[str] = Field(default_factory=list)