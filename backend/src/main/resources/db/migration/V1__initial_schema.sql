CREATE TABLE organizations (
    id UUID PRIMARY KEY,
    name VARCHAR(160) NOT NULL,
    slug VARCHAR(100) NOT NULL UNIQUE,
    plan VARCHAR(40) NOT NULL DEFAULT 'STARTER',
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE users (
    id UUID PRIMARY KEY,
    name VARCHAR(140) NOT NULL,
    email VARCHAR(190) NOT NULL UNIQUE,
    password_hash VARCHAR(100) NOT NULL,
    phone VARCHAR(30),
    profile_picture VARCHAR(500),
    role VARCHAR(30) NOT NULL,
    organization_id UUID REFERENCES organizations(id),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX idx_users_org_role ON users(organization_id, role);
CREATE INDEX idx_users_email ON users(email);

CREATE TABLE candidate_profiles (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL UNIQUE REFERENCES users(id),
    name VARCHAR(140) NOT NULL,
    email VARCHAR(190) NOT NULL,
    phone VARCHAR(30),
    headline VARCHAR(180),
    summary TEXT,
    skills_csv TEXT,
    years_experience INTEGER,
    education VARCHAR(180),
    location VARCHAR(140),
    current_status VARCHAR(30) DEFAULT 'APPLIED',
    resume_url VARCHAR(700),
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX idx_candidates_email ON candidate_profiles(email);

CREATE TABLE jobs (
    id UUID PRIMARY KEY,
    organization_id UUID NOT NULL REFERENCES organizations(id),
    created_by UUID NOT NULL REFERENCES users(id),
    title VARCHAR(180) NOT NULL,
    description TEXT NOT NULL,
    required_skills TEXT,
    location VARCHAR(140),
    employment_type VARCHAR(30),
    experience_min INTEGER,
    experience_max INTEGER,
    salary_min NUMERIC(14,2),
    salary_max NUMERIC(14,2),
    currency VARCHAR(8),
    status VARCHAR(20) NOT NULL,
    published_at TIMESTAMPTZ,
    deleted BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX idx_jobs_org_status ON jobs(organization_id, status);
CREATE INDEX idx_jobs_created ON jobs(created_at);

CREATE TABLE applications (
    id UUID PRIMARY KEY,
    organization_id UUID NOT NULL REFERENCES organizations(id),
    job_id UUID NOT NULL REFERENCES jobs(id),
    candidate_id UUID NOT NULL REFERENCES candidate_profiles(id),
    cover_letter TEXT,
    source VARCHAR(50),
    status VARCHAR(24) NOT NULL,
    screening_status VARCHAR(20) NOT NULL,
    match_score NUMERIC(5,2),
    screening_summary TEXT,
    screening_error TEXT,
    applied_at TIMESTAMPTZ NOT NULL,
    status_updated_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL,
    CONSTRAINT uk_application_job_candidate UNIQUE(job_id, candidate_id)
);
CREATE INDEX idx_applications_org_status ON applications(organization_id, status);
CREATE INDEX idx_applications_candidate ON applications(candidate_id);
CREATE INDEX idx_applications_job ON applications(job_id);

CREATE TABLE resumes (
    id UUID PRIMARY KEY,
    candidate_id UUID NOT NULL REFERENCES candidate_profiles(id),
    organization_id UUID REFERENCES organizations(id),
    original_filename VARCHAR(255) NOT NULL,
    storage_key VARCHAR(700) NOT NULL,
    content_type VARCHAR(120) NOT NULL,
    size_bytes BIGINT NOT NULL,
    parsed_text TEXT,
    parse_status VARCHAR(24),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX idx_resumes_candidate ON resumes(candidate_id);
CREATE INDEX idx_resumes_org ON resumes(organization_id);

CREATE TABLE interviews (
    id UUID PRIMARY KEY,
    organization_id UUID NOT NULL REFERENCES organizations(id),
    application_id UUID NOT NULL REFERENCES applications(id),
    interviewer_user_id UUID NOT NULL REFERENCES users(id),
    created_by UUID NOT NULL REFERENCES users(id),
    scheduled_at TIMESTAMPTZ NOT NULL,
    mode VARCHAR(16) NOT NULL,
    status VARCHAR(20) NOT NULL,
    meeting_link VARCHAR(700),
    location VARCHAR(250),
    notes TEXT,
    timezone VARCHAR(60),
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX idx_interviews_org_schedule ON interviews(organization_id, scheduled_at);
CREATE INDEX idx_interviews_application ON interviews(application_id);

CREATE TABLE interview_evaluations (
    id UUID PRIMARY KEY,
    interview_id UUID NOT NULL REFERENCES interviews(id),
    interviewer_user_id UUID NOT NULL REFERENCES users(id),
    score NUMERIC(4,2) NOT NULL,
    feedback TEXT,
    recommendation VARCHAR(20) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX idx_evaluations_interview ON interview_evaluations(interview_id);
CREATE INDEX idx_evaluations_interviewer ON interview_evaluations(interviewer_user_id);

CREATE TABLE offers (
    id UUID PRIMARY KEY,
    organization_id UUID NOT NULL REFERENCES organizations(id),
    application_id UUID NOT NULL UNIQUE REFERENCES applications(id),
    created_by UUID NOT NULL REFERENCES users(id),
    job_title VARCHAR(180) NOT NULL,
    salary NUMERIC(14,2) NOT NULL,
    currency VARCHAR(8) NOT NULL,
    start_date DATE,
    expires_at TIMESTAMPTZ,
    status VARCHAR(20) NOT NULL,
    letter_storage_key VARCHAR(700),
    notes TEXT,
    responded_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX idx_offers_application ON offers(application_id);
CREATE INDEX idx_offers_org_status ON offers(organization_id, status);

CREATE TABLE notifications (
    id UUID PRIMARY KEY,
    organization_id UUID REFERENCES organizations(id),
    recipient_user_id UUID NOT NULL REFERENCES users(id),
    title VARCHAR(180) NOT NULL,
    message TEXT NOT NULL,
    type VARCHAR(40) NOT NULL,
    related_resource_type VARCHAR(40),
    related_resource_id UUID,
    read_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX idx_notifications_recipient_created ON notifications(recipient_user_id, created_at);
CREATE INDEX idx_notifications_unread ON notifications(recipient_user_id, read_at);

CREATE TABLE refresh_tokens (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id),
    token_hash VARCHAR(64) NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL,
    revoked_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX idx_refresh_hash ON refresh_tokens(token_hash);
CREATE INDEX idx_refresh_user ON refresh_tokens(user_id);

CREATE TABLE audit_logs (
    id UUID PRIMARY KEY,
    organization_id UUID REFERENCES organizations(id),
    actor_user_id UUID REFERENCES users(id),
    action VARCHAR(80) NOT NULL,
    resource_type VARCHAR(80),
    resource_id VARCHAR(80),
    ip_address VARCHAR(60),
    user_agent VARCHAR(500),
    details TEXT,
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX idx_audit_org_created ON audit_logs(organization_id, created_at);
CREATE INDEX idx_audit_actor ON audit_logs(actor_user_id);


CREATE TABLE password_reset_tokens (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id),
    token_hash VARCHAR(64) NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL,
    used_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX idx_password_reset_hash ON password_reset_tokens(token_hash);
CREATE INDEX idx_password_reset_user ON password_reset_tokens(user_id);
