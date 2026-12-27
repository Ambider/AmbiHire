from typing import Optional, Literal

from pydantic import BaseModel, Field

from app.modules.resume_parser.schemas import CandidateProfile

from pydantic import model_validator

SkillCategoryType = Literal[
    "programming_languages",
    "frameworks_libraries",
    "databases",
    "tools_platforms",
    "cloud_devops",
    "data_ai_ml",
    "web_mobile",
    "security_networking",
    "methodologies",
    "domain_knowledge",
    "soft_skills",
    "other"
]

class SkillExtractionRequest(BaseModel):
    candidate: CandidateProfile


class SkillEvidence(BaseModel):
    source: Literal[
        "skills",
        "work_experience",
        "projects",
        "education",
        "certifications",
        "publications",
        "achievements",
        "additional_information",
        "professional_summary",
        "languages",
        "other"
    ]

    description: str
    source_title: Optional[str] = None


class ExtractedSkill(BaseModel):
    name: str
    category: SkillCategoryType

    skill_origin: Literal[
        "explicit",
        "evidence_based"
    ]

    confidence: float = Field(ge=0, le=1)

    evidence: list[SkillEvidence] = Field(
        default_factory=list
    )

    @model_validator(mode="after")
    def validate_evidence(self):
        if self.skill_origin == "evidence_based" and not self.evidence:
            raise ValueError(
                "Evidence-based skills must include supporting evidence."
            )
        return self


class SkillExtractionResponse(BaseModel):
    success: bool
    candidate_name: Optional[str] = None

    skills: list[ExtractedSkill] = Field(
        default_factory=list
    )

    warnings: list[str] = Field(
        default_factory=list
    )

class CandidateSummaryRequest(BaseModel):
    candidate: CandidateProfile


class CandidateSummaryResponse(BaseModel):
    success: bool
    candidate_name: Optional[str] = None
    professional_summary: str
    key_strengths: list[str] = Field(default_factory=list)
    experience_highlights: list[str] = Field(default_factory=list)
    suitable_roles: list[str] = Field(default_factory=list)
    warnings: list[str] = Field(default_factory=list)
    