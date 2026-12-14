# AmbiHire Organisation Platform — Implementation Report

Companion to [`ORGANISATION_IMPLEMENTATION_PLAN.md`](ORGANISATION_IMPLEMENTATION_PLAN.md). This report describes what was actually implemented, how it was verified, and what remains unverified or intentionally out of scope.

## Baseline and safety

- Read `docs/AMBihire_BACKEND_AUDIT_REPORT.md` first as requested: **the file does not exist anywhere in the checkout**. That discrepancy is recorded in the plan. Source code, `docs/PROJECT_DOCUMENTATION.md` and `backend/docs/api-overview.md` were used as the baseline.
- There is **no `.git` directory** in `AmbiHire-main` or `backend`. No Git commands were run; nothing was reset, stashed, checked out or deleted.
- Baseline before changes: `mvn -B -DskipTests compile` → BUILD SUCCESS (105 sources).
- Final: `mvn -B test` → BUILD SUCCESS, **52 tests, 0 failures, 0 errors, 0 skipped** (including Flyway V1+V2 + Hibernate schema validation and repository visibility queries on PostgreSQL 16 via Testcontainers).
- `V1__initial_schema.sql` is byte-for-byte unchanged. All schema work is in the new additive `V2__organisation_platform.sql`.

## What was implemented

### Phase A — multi-organisation identity and tenancy

- Removed `RECRUITER` from `Role`; added `OWNER`, `ADMIN`.
- Added `organization_members` membership model, `OrganizationRole`, `OrganizationPermission`, `MembershipStatus`, `OrganizationContext`, `OrganizationAccessService`.
- JWT now carries active `organizationId`, `orgRole` and `jti`. Legacy `RECRUITER` claims are mapped to `HIRING_MANAGER` both in the Spring Security converter and in `CurrentUser.roles()`.
- Login/refresh resolve the active membership; `POST /api/organizations/{id}/activate` re-issues a scoped access token.
- All organisation-scoped access is revalidated against the database on every request. Path organisation ids are never trusted.

### Phase B — self-registration and organisation profile

- `POST /api/organizations/register` is public (or authenticated). The first user becomes `OWNER` in a new membership; the organisation starts `PENDING`.
- `GET /api/organizations/mine`, `GET|PUT /api/organizations/{id}`, activation endpoint.
- Slug/email/registration-number uniqueness checks; suspended organisations can be read but not written.

### Phase C — verification

- Layers: business-email OTP, DNS TXT domain proof, optional business-registry provider, explainable risk assessment.
- OTPs: 6 digits, per-row salt, SHA-256 only, 10-minute expiry, 5 attempts, 60-second resend cooldown, 5 sends/hour, single use.
- Domain token: 24 random bytes, SHA-256 stored, checked through JDK JNDI (no new dependency).
- `OrganizationVerificationProvider` is unconfigured by default. No fake registry result is produced.
- Automatic approval only when email is verified **and** domain evidence is strong; otherwise `UNDER_REVIEW`.
- Super Admin review queue and approve/reject/under-review/suspend/reinstate endpoints.

### Phase D — invitations and join requests

- Invitations: 32 random bytes, SHA-256 stored, 7-day expiry, single use, email-bound acceptance. Owners cannot grant `OWNER` by invitation; only owners can invite admins.
- Join requests: approval always creates `HIRING_MANAGER`, never `OWNER`/`ADMIN`.
- Membership role changes enforce ranking and last-owner protection.

### Phase E — organisation jobs

- Jobs are owned by an organisation and created by a user. New jobs always start `DRAFT`; client-supplied `status` is ignored.
- Lifecycle endpoints: publish, pause, close, archive. Publishing requires an active `VERIFIED` organisation.
- Hiring managers only see/manage jobs they created or are assigned to.
- Job assignments target active `HIRING_MANAGER` members only. `OWNER`/`ADMIN` already have organisation-wide job access, so they are not auto-assigned and cannot be assigned through the endpoint. Existing creator assignments from the V2 backfill remain harmless.
- Legacy `/api/jobs` endpoints remain, now backed by the caller's active organisation.

### Phase F — candidate discovery and privacy

- `discovery` package: applicants, recommended candidates, detail, saved/shortlist/reject/contact, manual refresh.
- Applicants reuse the application module. Recommended candidates come from `candidate_matches`.
- `saved_candidates` records staff interactions without creating implicit applications.
- Contact masking: email/phone are returned only when the candidate set `contact_visible` or applied to this job for this organisation. Contact reveals are audited.
- Candidate consent endpoints: `PUT /api/candidates/me/privacy`.

### Phase G — deterministic matching

- `MatchingEngine` scores skills (40%), education (25%), experience (15%), location (10%), qualifications (10%) with configurable, versioned weights.
- Mandatory skills are evaluated separately and never folded into the weighted score.
- `MatchingService` performs idempotent upserts and publishes recalculation requests to a new RabbitMQ queue (`matching.requested`).
- Publishing a job never blocks on matching: queue failures are logged and the synchronous refresh endpoint remains available.
- The external AI contract exposes only single-pair scoring, so no batch AI ranking is assumed.

### Phase H — applicants vs recommended

- Applicant workflow (statuses, screening, interviews, offers) is unchanged and remains application-based.
- Recommended-candidate interactions stay in `saved_candidates`; no application is created on the candidate's behalf.

### Phase I — tests, docs, audit

- Added test dependencies and the first test suite under `src/test/java`.
- Updated `backend/docs/api-overview.md` for the new roles, organisation, verification, job and discovery APIs.
- Audit events added for registration, verification, invitations, join requests, job lifecycle/assignments, discovery actions and contact reveals.
- Notifications reuse the existing `NotificationService`.

## Database changes (V2, additive)

1. `organizations`: profile fields, verification/email/domain/risk/suspension fields. Pre-existing organisations backfilled to `VERIFIED`; new rows default `PENDING`.
2. `users.role`: `RECRUITER` → `HIRING_MANAGER`.
3. `organization_members` with backfill from `users.organization_id`; an owner is ensured per pre-existing organisation.
4. New tables: `organization_invitations`, `organization_join_requests`, `organization_email_otps`, `organization_verifications`, `organization_verification_documents`.
5. New tables: `job_assignments` (existing creators backfilled), `candidate_matches`, `saved_candidates`.
6. `jobs`: `mandatory_skills`, `education_requirement`, `qualifications`.
7. `candidate_profiles`: `visible_to_organizations`, `contact_visible`, `consent_updated_at`.
8. Indexes and unique constraints for all of the above.

No columns, tables or rows are dropped.

## API surface added

- Organisation self-service, membership, invitations, join requests, verification and Super Admin review.
- Organisation-scoped jobs, lifecycle transitions and assignments.
- Candidate discovery, privacy consent, contact reveal and manual matching refresh.
- Legacy job APIs retained for compatibility.

See `backend/docs/api-overview.md` for request bodies, access rules and configuration keys.

## Verification evidence

| Check | Result |
|---|---|
| `mvn -B -DskipTests compile` | BUILD SUCCESS (157 sources) |
| `mvn -B test` | BUILD SUCCESS — 52 tests, 0 failures, 0 errors, 0 skipped |
| Flyway V1+V2 migration on PostgreSQL 16 | Applied successfully in Testcontainers |
| Hibernate `ddl-auto=validate` against migrated schema | Passed |
| Unit tests | Matching engine, job lifecycle policy, tenant access, discovery privacy/shortlisting/contact audit, assignment roles, publishing gates, resume authorization, multi-organisation login/switch, application eligibility |
| Repository tests | `findPubliclyVisible` and `findRecommended` behaviour against real PostgreSQL 16 |
| Testcontainers tests | Run when Docker is available; `disabledWithoutDocker = true` keeps the suite runnable elsewhere |

## Final security audit (post-implementation)

The final audit re-read the candidate visibility, assignment, tenancy, discovery, resume and verification paths. The following issues were found and fixed:

1. **Candidate list bypassed the organisation publishing gate.** `JobService.list()` used `findByStatusAndDeletedFalse(OPEN)` for candidates, exposing jobs from unverified/suspended/inactive organisations. It now uses `JobRepository.findPubliclyVisible(OPEN, VERIFIED)`, the same query as `/api/jobs/published`.
2. **Apply endpoint allowed stale public jobs.** A candidate who knew a job id could apply after its organisation had been suspended, rejected or deactivated. `ApplicationService.create()` now re-checks `Organization.canPublishJobs()` and returns the same masked “Published job not found” response.
3. **Assignments could target owners/admins.** `JobService.assign()` now only accepts active `HIRING_MANAGER` members. Creator auto-assignment also runs only for hiring-manager creators; `OWNER`/`ADMIN` already have organisation-wide job access.
4. **Cached published jobs could outlive a verification decision.** Verification state changes now evict `publishedJobs`: submit, domain verification, email OTP verification, approve, reject, under-review, suspend and reinstate.
5. **Login fallback could issue a token for another suspended organisation.** Active-organisation resolution now skips every suspended or missing organisation, not only the previously selected default.

Already-correct behaviour confirmed by inspection and new regression tests:

- Candidate detail access requires an `OPEN` job from an active `VERIFIED` organisation and does not require membership.
- Organisation path ids are compared with the job’s database organisation before access revalidation; cross-organisation reads/manages return masked `404`.
- Membership suspension/removal removes the ACTIVE membership row, so `OrganizationAccessService` rejects access and cannot be bypassed by a frontend-supplied organisation id.
- Applicants are read from applications; recommended candidates come from `findRecommended`, which excludes applicants and non-visible profiles. Shortlisting a recommended candidate does not create an application.
- Contact/email/phone masking, contact-reveal auditing, and resume access (candidate owner, platform admin, or staff with an application in the active organisation) were verified with tests.
- Publishing is denied for `PENDING`, `UNDER_REVIEW`, `REJECTED`, `SUSPENDED` and inactive organisations, and allowed only for active `VERIFIED` organisations.

Regression coverage added: `JobServiceTest`, `JobRepositoryVisibilityTest` (PostgreSQL/Testcontainers), `ApplicationServiceTest`, `AuthServiceTest`, `ResumeServiceTest`, plus applicant/recommended separation and successful contact-audit cases in `CandidateDiscoveryServiceTest`.

## Intentionally breaking / compatibility notes

- `RECRUITER` is gone. Existing users were migrated; in-flight JWTs still work through the claim shim.
- Job `status` on create/update is ignored. Use publish/pause/close.
- `JobStatus.PAUSED` was added.
- New organisations cannot publish until verified.

## Not verified / remaining work

- **Email delivery**: `MAIL_ENABLED=false` by default. OTP/invitation flows persist correctly and report `emailDeliveryEnabled=false`, but actual provider delivery was not exercised.
- **RabbitMQ and Redis**: code paths and configuration exist, but no integration test was run against live brokers. Queue publishing fails open by design. The new `publishedJobs` cache evictions are unit-reviewed but were not exercised against a live Redis instance.
- **DNS verification**: JDK JNDI lookup is implemented; no live DNS provider was tested.
- **Business registry**: no provider is configured; automated registry verification is therefore unavailable by design.
- **External AI**: only the existing single-pair scoring contract is used; no batch endpoint was invented.
- **Frontend**: not modified in this task.
- **Production data migration**: V2 was validated on an empty schema and with backfill SQL, but not against a production-sized dataset. Review the backfill statements before deployment.
- **API documentation annotations**: controllers carry OpenAPI `@Operation`/`@Tag` metadata for the new modules; generated schema details should be spot-checked in Swagger UI at runtime.
