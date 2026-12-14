-- AmbiHire Organisation Platform — additive migration.
-- V1__initial_schema.sql is never modified. All changes below are additive or
-- non-destructive data backfills (no table/column drops, no row deletions).

-- ---------------------------------------------------------------------------
-- 1. Organisation profile + verification state
-- ---------------------------------------------------------------------------
ALTER TABLE organizations ADD COLUMN official_email VARCHAR(190);
ALTER TABLE organizations ADD COLUMN website VARCHAR(500);
ALTER TABLE organizations ADD COLUMN industry VARCHAR(120);
ALTER TABLE organizations ADD COLUMN company_size VARCHAR(40);
ALTER TABLE organizations ADD COLUMN description TEXT;
ALTER TABLE organizations ADD COLUMN registration_number VARCHAR(120);
ALTER TABLE organizations ADD COLUMN logo_url VARCHAR(700);
ALTER TABLE organizations ADD COLUMN verification_status VARCHAR(30) NOT NULL DEFAULT 'PENDING';
ALTER TABLE organizations ADD COLUMN email_verification_status VARCHAR(20) NOT NULL DEFAULT 'PENDING';
ALTER TABLE organizations ADD COLUMN email_verified_at TIMESTAMPTZ;
ALTER TABLE organizations ADD COLUMN domain_verified BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE organizations ADD COLUMN domain_verified_at TIMESTAMPTZ;
ALTER TABLE organizations ADD COLUMN domain_verification_token_hash VARCHAR(64);
ALTER TABLE organizations ADD COLUMN risk_level VARCHAR(20);
ALTER TABLE organizations ADD COLUMN verification_notes TEXT;
ALTER TABLE organizations ADD COLUMN suspended_reason TEXT;
ALTER TABLE organizations ADD COLUMN suspended_at TIMESTAMPTZ;

-- Pre-existing organisations were provisioned by the platform administrator before
-- self-registration existed, so they are treated as verified. New rows keep PENDING.
UPDATE organizations SET verification_status = 'VERIFIED', email_verification_status = 'VERIFIED';

CREATE INDEX idx_organizations_verification ON organizations(verification_status);
CREATE INDEX idx_organizations_email ON organizations(official_email);
CREATE UNIQUE INDEX uk_organizations_official_email
    ON organizations(lower(official_email)) WHERE official_email IS NOT NULL;
CREATE UNIQUE INDEX uk_organizations_registration_number
    ON organizations(lower(registration_number)) WHERE registration_number IS NOT NULL;

-- ---------------------------------------------------------------------------
-- 2. Platform role: RECRUITER is removed and mapped to HIRING_MANAGER
-- ---------------------------------------------------------------------------
UPDATE users SET role = 'HIRING_MANAGER' WHERE role = 'RECRUITER';

-- ---------------------------------------------------------------------------
-- 3. Organisation membership (authoritative tenant link)
-- ---------------------------------------------------------------------------
CREATE TABLE organization_members (
    id UUID PRIMARY KEY,
    organization_id UUID NOT NULL REFERENCES organizations(id),
    user_id UUID NOT NULL REFERENCES users(id),
    role VARCHAR(30) NOT NULL,
    status VARCHAR(20) NOT NULL,
    joined_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL,
    CONSTRAINT uk_org_member_user_org UNIQUE (user_id, organization_id)
);
CREATE INDEX idx_org_members_org_status ON organization_members(organization_id, status);
CREATE INDEX idx_org_members_user_status ON organization_members(user_id, status);

-- Backfill memberships for existing organisation-scoped staff so nobody loses access.
INSERT INTO organization_members (id, organization_id, user_id, role, status, joined_at, created_at, updated_at)
SELECT gen_random_uuid(), u.organization_id, u.id,
       CASE u.role
           WHEN 'OWNER' THEN 'OWNER'
           WHEN 'ADMIN' THEN 'ADMIN'
           ELSE 'HIRING_MANAGER'
       END,
       'ACTIVE', now(), now(), now()
FROM users u
WHERE u.organization_id IS NOT NULL
  AND u.role IN ('OWNER', 'ADMIN', 'HIRING_MANAGER')
  AND NOT EXISTS (
      SELECT 1 FROM organization_members m
      WHERE m.user_id = u.id AND m.organization_id = u.organization_id
  );

-- Ensure every pre-existing organisation keeps at least one owner.
UPDATE organization_members m
SET role = 'OWNER'
WHERE m.id IN (
    SELECT DISTINCT ON (organization_id) id
    FROM organization_members
    WHERE organization_id NOT IN (
        SELECT organization_id FROM organization_members WHERE role = 'OWNER'
    )
    ORDER BY organization_id, created_at
);

-- ---------------------------------------------------------------------------
-- 4. Invitations, join requests, business-email OTPs
-- ---------------------------------------------------------------------------
CREATE TABLE organization_invitations (
    id UUID PRIMARY KEY,
    organization_id UUID NOT NULL REFERENCES organizations(id),
    email VARCHAR(190) NOT NULL,
    role VARCHAR(30) NOT NULL,
    status VARCHAR(20) NOT NULL,
    token_hash VARCHAR(64) NOT NULL,
    invited_by UUID NOT NULL REFERENCES users(id),
    expires_at TIMESTAMPTZ NOT NULL,
    accepted_at TIMESTAMPTZ,
    accepted_by_user_id UUID REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL,
    CONSTRAINT uk_org_invitation_token UNIQUE (token_hash)
);
CREATE INDEX idx_org_invitations_org_status ON organization_invitations(organization_id, status);
CREATE INDEX idx_org_invitations_email ON organization_invitations(email);

CREATE TABLE organization_join_requests (
    id UUID PRIMARY KEY,
    organization_id UUID NOT NULL REFERENCES organizations(id),
    user_id UUID NOT NULL REFERENCES users(id),
    message TEXT,
    status VARCHAR(20) NOT NULL,
    reviewed_by UUID REFERENCES users(id),
    reviewed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL,
    CONSTRAINT uk_org_join_request_user UNIQUE (organization_id, user_id)
);
CREATE INDEX idx_org_join_requests_org_status ON organization_join_requests(organization_id, status);

CREATE TABLE organization_email_otps (
    id UUID PRIMARY KEY,
    organization_id UUID NOT NULL REFERENCES organizations(id),
    email VARCHAR(190) NOT NULL,
    otp_hash VARCHAR(64) NOT NULL,
    otp_salt VARCHAR(64) NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0,
    max_attempts INTEGER NOT NULL DEFAULT 5,
    consumed_at TIMESTAMPTZ,
    last_sent_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX idx_org_otps_org_created ON organization_email_otps(organization_id, created_at);
CREATE INDEX idx_org_otps_email ON organization_email_otps(email);

-- ---------------------------------------------------------------------------
-- 5. Verification cases and documents
-- ---------------------------------------------------------------------------
CREATE TABLE organization_verifications (
    id UUID PRIMARY KEY,
    organization_id UUID NOT NULL REFERENCES organizations(id),
    status VARCHAR(30) NOT NULL,
    submitted_by UUID REFERENCES users(id),
    evidence_summary TEXT,
    risk_level VARCHAR(20),
    risk_factors TEXT,
    recommendation VARCHAR(40),
    reviewed_by UUID REFERENCES users(id),
    reviewed_at TIMESTAMPTZ,
    decision_notes TEXT,
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX idx_org_verifications_org_created ON organization_verifications(organization_id, created_at);
CREATE INDEX idx_org_verifications_status ON organization_verifications(status);

CREATE TABLE organization_verification_documents (
    id UUID PRIMARY KEY,
    organization_id UUID NOT NULL REFERENCES organizations(id),
    verification_id UUID REFERENCES organization_verifications(id),
    document_type VARCHAR(60) NOT NULL,
    original_filename VARCHAR(255) NOT NULL,
    storage_key VARCHAR(700) NOT NULL,
    content_type VARCHAR(120) NOT NULL,
    size_bytes BIGINT NOT NULL,
    uploaded_by UUID NOT NULL REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX idx_org_verification_docs_org ON organization_verification_documents(organization_id);

-- ---------------------------------------------------------------------------
-- 6. Job assignments
-- ---------------------------------------------------------------------------
CREATE TABLE job_assignments (
    id UUID PRIMARY KEY,
    organization_id UUID NOT NULL REFERENCES organizations(id),
    job_id UUID NOT NULL REFERENCES jobs(id),
    user_id UUID NOT NULL REFERENCES users(id),
    assigned_by UUID NOT NULL REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL,
    CONSTRAINT uk_job_assignment_job_user UNIQUE (job_id, user_id)
);
CREATE INDEX idx_job_assignments_job ON job_assignments(job_id);
CREATE INDEX idx_job_assignments_user ON job_assignments(user_id);

-- Existing jobs stay reachable to their creators: assign the creator to the job.
INSERT INTO job_assignments (id, organization_id, job_id, user_id, assigned_by, created_at, updated_at)
SELECT gen_random_uuid(), j.organization_id, j.id, j.created_by, j.created_by, now(), now()
FROM jobs j
WHERE NOT EXISTS (
    SELECT 1 FROM job_assignments a WHERE a.job_id = j.id AND a.user_id = j.created_by
);

-- ---------------------------------------------------------------------------
-- 7. Job requirement columns
-- ---------------------------------------------------------------------------
ALTER TABLE jobs ADD COLUMN mandatory_skills TEXT;
ALTER TABLE jobs ADD COLUMN education_requirement VARCHAR(180);
ALTER TABLE jobs ADD COLUMN qualifications TEXT;

-- ---------------------------------------------------------------------------
-- 8. Candidate discovery: consent columns
-- ---------------------------------------------------------------------------
ALTER TABLE candidate_profiles ADD COLUMN visible_to_organizations BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE candidate_profiles ADD COLUMN contact_visible BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE candidate_profiles ADD COLUMN consent_updated_at TIMESTAMPTZ;

-- ---------------------------------------------------------------------------
-- 9. Matching results and discovery interactions
-- ---------------------------------------------------------------------------
CREATE TABLE candidate_matches (
    id UUID PRIMARY KEY,
    organization_id UUID NOT NULL REFERENCES organizations(id),
    candidate_id UUID NOT NULL REFERENCES candidate_profiles(id),
    job_id UUID NOT NULL REFERENCES jobs(id),
    match_score NUMERIC(5,2) NOT NULL,
    skill_score INTEGER NOT NULL,
    education_score INTEGER NOT NULL,
    experience_score INTEGER NOT NULL,
    location_score INTEGER NOT NULL,
    qualification_score INTEGER NOT NULL,
    matched_skills TEXT,
    missing_skills TEXT,
    mandatory_requirements_met BOOLEAN NOT NULL,
    algorithm_version VARCHAR(30) NOT NULL,
    calculated_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL,
    CONSTRAINT uk_candidate_match_job_candidate UNIQUE (candidate_id, job_id)
);
CREATE INDEX idx_candidate_matches_job_score ON candidate_matches(job_id, match_score);
CREATE INDEX idx_candidate_matches_org_job ON candidate_matches(organization_id, job_id);

CREATE TABLE saved_candidates (
    id UUID PRIMARY KEY,
    organization_id UUID NOT NULL REFERENCES organizations(id),
    job_id UUID NOT NULL REFERENCES jobs(id),
    candidate_id UUID NOT NULL REFERENCES candidate_profiles(id),
    stage VARCHAR(20) NOT NULL,
    note TEXT,
    created_by UUID NOT NULL REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL,
    CONSTRAINT uk_saved_candidate_job_candidate UNIQUE (job_id, candidate_id)
);
CREATE INDEX idx_saved_candidates_org_job ON saved_candidates(organization_id, job_id);
CREATE INDEX idx_saved_candidates_stage ON saved_candidates(organization_id, stage);
