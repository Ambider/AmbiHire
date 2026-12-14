# AmbiHire Organisation Platform — Implementation Plan

Status: living document. Updated as phases are implemented.

Implementation status: **Phases A–I implemented.** See
[`ORGANISATION_IMPLEMENTATION_REPORT.md`](ORGANISATION_IMPLEMENTATION_REPORT.md) for the files,
schema, APIs, test evidence and unresolved items.

## 0. Repository safety and audit-report discrepancies

| Expected | Found in this checkout | Action |
|---|---|---|
| `docs/AMBihire_BACKEND_AUDIT_REPORT.md` | **Not present anywhere** in `AmbiHire-main` | Treated as unavailable. Current source code + `docs/PROJECT_DOCUMENTATION.md` + `backend/docs/api-overview.md` used as the baseline. |
| Git working tree to inspect | **No `.git` directory** at `AmbiHire-main` or `backend` | No Git operations performed. Nothing was reset, stashed, checked out or deleted. Existing files are preserved. |
| Spring Boot 3.x (per project doc) | Spring Boot **4.2.0** parent (`spring-boot-starter-webmvc`, Java 21) | Kept. All new code targets the existing Boot 4 APIs already used (e.g. `spring-boot-starter-flyway`, `RestClient`). |
| Existing test sources | **None** (`src/test` did not exist) | New test foundation created under `src/test/java`. |
| Flyway history | Only `V1__initial_schema.sql` | V1 left byte-for-byte untouched. All changes are additive `V2__...` migrations. |
| Auth changes "in progress" | Current `AuthService` uses refresh-token rotation, SHA-256 token hashes, HttpOnly cookie, BCrypt(12), JWT HS256 with `roles` + `organizationId` claims | Preserved. Extended additively (active org + org role claims, legacy `RECRUITER` claim shim). |
| "No Recruiter" | `Role.RECRUITER` is used in 20+ places and in `users.role` | Removed from the role model. `RECRUITER` rows are migrated to `HIRING_MANAGER`. Legacy in-flight JWTs carrying `RECRUITER` are mapped to `HIRING_MANAGER` on decode so nobody is silently locked out. |

Baseline verification before any change: `mvn -B -DskipTests compile` → **BUILD SUCCESS** (105 sources).

## 1. Existing components to reuse (do not duplicate)

- `common/ApiResponse`, `common/PageResponse`, `common/GlobalExceptionHandler`, `common/BaseEntity`
- `common/BadRequestException`, `ConflictException`, `ForbiddenException`, `ResourceNotFoundException`
- `identity/User`, `UserRepository`, `AuthService`, `AuthController`, refresh-token rotation, `JwtService`, `CurrentUser`
- `security/RateLimitFilter` (Redis), `config/SecurityConfig`, `config/RabbitConfig`, `config/AsyncConfig`
- `audit/AuditService`, `audit/AuditLog`
- `notifications/NotificationService`, `mail/EmailDeliveryService`
- `candidates/CandidateProfile`, `CandidateRepository`, `CandidateService`
- `jobs/Job`, `JobRepository`, `JobService`
- `applications/ApplicationRecord`, `ApplicationRepository`, `ApplicationService`, `ApplicationStatusPolicy`
- `interviews/*`, `offers/*`, `resumes/*`
- `screening/AiServiceClient`, `ScreeningService`, `ScreeningQueueListener` (application screening stays separate from discovery matching)
- `analytics/DashboardService`

## 2. Existing components to modify

| File | Change | Reason |
|---|---|---|
| `common/Role.java` | Add `OWNER`, `ADMIN`; remove `RECRUITER` | New role model |
| `security/JwtService.java` | Emit active `organizationId`, `orgRole`, `jti`; overload for explicit active org | Org context in token |
| `security/CurrentUser.java` | Add `orgRole()`, `optionalId()`, roles list | Org context/revalidation |
| `config/SecurityConfig.java` | Permit org self-registration; legacy `RECRUITER`→`HIRING_MANAGER` claim mapping | Compatibility |
| `identity/AuthService.java` | Resolve active membership at login/refresh; issue token for chosen org | Multi-org |
| `identity/IdentityDtos.java` | Add `orgRole`, `organizations` to summaries (additive) | Multi-org UI |
| `organization/Organization.java` | Add profile, verification and suspension fields | Phase 2/4 |
| `organization/OrganizationService.java` | Self-registration, profile, membership, invitations, onboarding | Phase 2/3 |
| `organization/OrganizationController.java` | Remove class-level Super-Admin gate; add self-service APIs | Phase 2 |
| `jobs/Job.java`, `JobDtos`, `JobService`, `JobController` | Org ownership, DRAFT-first, publish/pause/close, assignments, verified-org gate | Phase 5 |
| `candidates/CandidateProfile`, `CandidateService`, `CandidateDtos` | Consent/visibility controls | Phase 6 |
| `applications/*`, `interviews/*`, `offers/*`, `resumes/*`, `screening/*`, `analytics/*` | Replace `RECRUITER` checks with `OWNER/ADMIN/HIRING_MANAGER`; tenant checks via `OrganizationAccessService` | No Recruiter role + tenant isolation |
| `candidates/CandidateService.search` | Keep inner-join applicant search for compatibility; discovery gets separate queries | Do not break existing API |

## 3. New components

### Authentication / tenancy (Phase A)
- `organization/OrganizationRole` (OWNER, ADMIN, HIRING_MANAGER), `OrganizationPermission`
- `organization/MembershipStatus` (INVITED, ACTIVE, SUSPENDED, REMOVED)
- `organization/OrganizationMember` + `OrganizationMemberRepository`
- `organization/OrganizationAccessService` (central revalidation + permission checks)
- `organization/OrganizationContext` (record)
- `identity/OrganizationSummary` (DTO for "my organisations")

### Organisation lifecycle (Phase B)
- `organization/OrganizationDtos` extended (registration, profile, members, switch)
- `organization/OrganizationRegistrationService`
- `organization/OrganizationSlug` helper

### Verification (Phase C)
- `OrganizationVerificationStatus`, `EmailVerificationStatus`
- `organization/OrganizationEmailOtp` + repository + `OrganizationOtpService`
- `organization/DomainAssessment` + `OrganizationDomainService`
- `organization/DnsTxtVerifier` (interface) + `JndiDnsTxtVerifier` (JDK JNDI, no new dependency)
- `organization/OrganizationVerificationProvider` (provider-independent registry contract) + `UnconfiguredVerificationProvider`
- `organization/OrganizationVerification` + documents entity/repositories
- `organization/OrganizationVerificationService`
- `organization/OrganizationAdminController` (Super Admin review/approve/reject/suspend)

### Membership onboarding (Phase D)
- `organization/OrganizationInvitation` + repository + `OrganizationInvitationService`
- `organization/OrganizationJoinRequest` + repository + `OrganizationJoinRequestService`
- `organization/OrganizationInvitationController` (`/api/organization-invitations`)

### Jobs (Phase E)
- `jobs/JobAssignment` + repository
- `jobs/JobStatusPolicy`
- `jobs/OrganizationJobController` (`/api/organizations/{organizationId}/jobs`)

### Candidate discovery (Phase F)
- `discovery/CandidateDiscoveryService`, `CandidateDiscoveryController`, `CandidateDiscoveryDtos`
- `discovery/CandidateVisibilityService` (masking + consent)
- `discovery/SavedCandidate` + repository (covers save/shortlist/reject without touching application lifecycle)
- `discovery/CandidateDiscoveryController` (`/api/organizations/{organizationId}/jobs/{jobId}/candidates/...`)

### AI matching (Phase G)
- `matching/MatchingWeights` (configurable, versioned)
- `matching/MatchingEngine` (deterministic weighted scoring)
- `matching/CandidateMatch` + repository
- `matching/MatchingService` (idempotent upsert, async recalculation)
- `matching/MatchingQueueListener`
- `config/RabbitConfig` additions (`matching.requested` queue/routing key)

### Tests (Phase I)
- `src/test/java/com/ambihire/...` unit tests (JUnit 5 + Mockito + AssertJ)
- One `@DataJpaTest` + Testcontainers PostgreSQL schema-validation test (`disabledWithoutDocker = true`)

## 4. Database migration sequence (additive only)

- `V1__initial_schema.sql` — **never modified**
- `V2__organisation_platform.sql`
  1. Extend `organizations` (profile, verification, domain token, suspension). Backfill pre-existing organisations to `VERIFIED` because they were admin-provisioned; new rows default `PENDING`.
  2. Migrate `users.role = 'RECRUITER'` → `'HIRING_MANAGER'`.
  3. Create `organization_members` + backfill ACTIVE memberships for existing org-scoped staff (preserves access).
  4. Create `organization_invitations`, `organization_join_requests`, `organization_email_otps`,
     `organization_verifications`, `organization_verification_documents`.
  5. Create `job_assignments`.
  6. Create `candidate_matches`, `saved_candidates`.
  7. Extend `jobs` (education/qualification/mandatory requirements) and `candidate_profiles` (visibility/consent).
  8. Indexes and unique constraints (idempotent-friendly, no destructive DDL).

Backfill safety: UUIDs, password hashes, candidate profiles, refresh tokens, jobs and applications are untouched. Only role text and new tables/columns change.

## 5. API implementation sequence

1. **A** — login/refresh now include org context; `POST /api/organizations/{id}/activate`.
2. **B** — `POST /api/organizations/register`, `GET /api/organizations/mine`, `GET|PUT /api/organizations/{id}`.
3. **C** — `.../verification`, `.../verification/submit`, `.../verification/email/send-otp`, `.../verification/email/verify-otp`, `.../verification/domain/initiate`, `.../verification/domain/verify`, `.../verification/documents`; admin review under `/api/admin/organizations`.
4. **D** — `.../invitations` CRUD, `POST /api/organization-invitations/accept`, `.../join-requests`.
5. **E** — `.../jobs` CRUD + `publish|pause|close`, `.../jobs/{jobId}/assignments`.
6. **F** — `.../jobs/{jobId}/candidates/applicants|recommended`, `.../candidates/{candidateId}`, `shortlist|reject|saved`, `contact`, `recommended/refresh`.
7. **G** — matching is background; results surface through the discovery APIs + `GET .../matches`.
8. **H** — applicants reuse the Application module; recommended candidates use `saved_candidates` (no implicit application).
9. **I** — audit events on every sensitive action, notifications via existing service, OpenAPI annotations.

All response bodies keep `ApiResponse` / `PageResponse`.

## 6. Security changes

- `OrganizationAccessService` is the single authority for org-scoped access. JWT `organizationId`/`orgRole` are hints only and are revalidated against DB on every org request.
- Tenant isolation: all org repos are queried by `organizationId`; cross-tenant lookups return `404` (masked) not `403`.
- Permissions: OWNER > ADMIN > HIRING_MANAGER. Only OWNER/ADMIN manage membership. Nobody can self-assign OWNER/ADMIN via join requests or invitations below their own level.
- Suspended/inactive organisations: member reads allowed, writes/publishing denied; jobs cannot be published.
- Verification: OTP hashed with per-row salt, 5 attempts, 10-minute expiry, 60s resend cooldown, max 5 sends/hour. Invitation tokens 32 random bytes, SHA-256 stored, 7-day expiry, single use.
- Candidate privacy: discovery only from `visible_to_organizations = true`; contact details masked unless `contact_visible` (or applicant relationship for that organisation). Every contact reveal is audited.
- Legacy JWT compatibility: `RECRUITER` claim maps to `HIRING_MANAGER`; access tokens stay 15 minutes. Existing refresh tokens remain valid (no schema change to `refresh_tokens`).

## 7. Integration dependencies

- PostgreSQL (Flyway) — required.
- Redis — rate limiting and job cache; existing fail-open behaviour retained.
- RabbitMQ — screening (existing) + matching (new). Matching enqueue is best-effort; manual refresh endpoint exists so a broker outage never blocks publishing.
- Email provider — OTP/invitation delivery. Disabled by default; flows persist and return status without pretending delivery succeeded.
- External AI (`AiServiceClient`) — only `/api/v1/matching/score` is known to exist. **No batch-ranking contract is assumed**; discovery matching is deterministic on the Java side. AI screening remains for applicants only.
- Business registry — `OrganizationVerificationProvider` is unconfigured by default; no fake verification results.

## 8. Testing strategy

- Pure unit tests with Mockito for services/policies (no infrastructure needed, always runnable).
- Deterministic `MatchingEngine` tests with fixed inputs.
- Security tests for tenant isolation, privilege escalation, masked access.
- Flyway+JPA validation test against Testcontainers PostgreSQL, skipped when Docker is unavailable.
- Regression tests for candidate register/login/profile and duplicate application.
- Every phase ends with `mvn -B test`; results reported honestly, including anything not executed.

## 9. Known compatibility notes

- `RECRUITER` is removed from `Role`. API consumers that check `user.role === "RECRUITER"` must use `HIRING_MANAGER`; old access tokens still work through the claim shim. Existing `RECRUITER` users keep working (migrated).
- Job `status` supplied on create/update is ignored; jobs start `DRAFT` and are published via `POST .../publish`. This is an intentional breaking change per the product rule.
- `JobStatus.PAUSED` added (additive enum value).
