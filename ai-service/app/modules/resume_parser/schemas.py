from typing import Optional

from pydantic import BaseModel, Field, ConfigDict


class FlexibleModel(BaseModel):
    model_config = ConfigDict(extra="ignore")


class SkillCategory(FlexibleModel):
    category: Optional[str] = None
    skills: list[str] = Field(default_factory=list)


class Education(FlexibleModel):
    institution: Optional[str] = None
    degree: Optional[str] = None
    field_of_study: Optional[str] = None
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    grade: Optional[str] = None
    location: Optional[str] = None
    description: Optional[str] = None


class WorkExperience(FlexibleModel):
    company: Optional[str] = None
    job_title: Optional[str] = None
    employment_type: Optional[str] = None
    location: Optional[str] = None
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    responsibilities: list[str] = Field(default_factory=list)


class Project(FlexibleModel):
    name: Optional[str] = None
    description: Optional[str] = None
    technologies: list[str] = Field(default_factory=list)
    url: Optional[str] = None


class Certification(FlexibleModel):
    name: Optional[str] = None
    issuer: Optional[str] = None
    date: Optional[str] = None
    status: Optional[str] = None
    credential_id: Optional[str] = None
    credential_url: Optional[str] = None


class Publication(FlexibleModel):
    title: Optional[str] = None
    authors: list[str] = Field(default_factory=list)
    publisher: Optional[str] = None
    date: Optional[str] = None
    url: Optional[str] = None
    description: Optional[str] = None


class Achievement(FlexibleModel):
    title: Optional[str] = None
    organization: Optional[str] = None
    date: Optional[str] = None
    description: Optional[str] = None


class AdditionalInformation(FlexibleModel):
    section: Optional[str] = None
    content: Optional[str] = None


class CandidateProfile(FlexibleModel):

    # Personal Information
    full_name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    location: Optional[str] = None

    # Online Profiles
    linkedin_url: Optional[str] = None
    github_url: Optional[str] = None
    portfolio_url: Optional[str] = None

    # Professional Information
    professional_summary: Optional[str] = None
    total_experience_years: Optional[float] = None
    skills: list[SkillCategory] = Field(default_factory=list)

    # Education and Employment
    education: list[Education] = Field(default_factory=list)
    work_experience: list[WorkExperience] = Field(default_factory=list)

    # Projects and Credentials
    projects: list[Project] = Field(default_factory=list)
    certifications: list[Certification] = Field(default_factory=list)
    publications: list[Publication] = Field(default_factory=list)
    achievements: list[Achievement] = Field(default_factory=list)

    # Other Information
    languages: list[str] = Field(default_factory=list)
    additional_information: list[AdditionalInformation] = Field(
        default_factory=list
    )


class ResumeParseResponse(BaseModel):
    success: bool
    filename: str
    candidate: CandidateProfile
    warnings: list[str] = Field(default_factory=list)