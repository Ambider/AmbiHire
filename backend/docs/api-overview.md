# AmbiHire API Overview

Base URL (local): `http://localhost:8080`  
Protected API header: `Authorization: Bearer <accessToken>`  
Response envelope: `{ "success": true, "message": "...", "data": ..., "timestamp": "..." }`

Swagger UI: `/swagger-ui.html`  
OpenAPI JSON: `/v3/api-docs`

## Roles

- `CANDIDATE`: self-service profile, job browse, apply, application tracking, resume, view interview and respond to own offers.
- `RECRUITER`: organization job, candidate, application, screening, interview and offer operations.
- `HIRING_MANAGER`: organization candidate/application review, screening, interviewing and evaluation.
- `SUPER_ADMIN`: organizations, staff provisioning, audit and platform-wide access.

## Auth — `/api/auth`

| Method | Path | Access | Purpose |
|---|---|---|---|
| POST | `/register` | Public | Create candidate account + profile |
| POST | `/login` | Public | Login; sets HttpOnly refresh cookie |
| POST | `/password/forgot` | Public | Send a one-time password reset link if the account exists |
| POST | `/password/reset` | Public | Consume a one-time token and reset password |
| POST | `/refresh` | Refresh cookie | Rotate refresh token and issue access token |
| POST | `/logout` | Refresh cookie | Revoke refresh token and clear cookie |
| GET | `/profile` | Authenticated | Current user profile |
| PUT | `/profile` | Authenticated | Update current user profile |

Register request:
```json
{"name":"Aarav Sharma","email":"aarav@example.com","password":"Use-A-Strong-Password-1","phone":"9876543210"}
```
Public registration always creates `CANDIDATE`; the `role` field is not accepted for privilege elevation.

## Organizations — `/api/organizations`

Super Admin only.

| Method | Path | Purpose |
|---|---|---|
| POST | `/` | Create organization |
| GET | `/` | Paginated organization list |
| POST | `/{organizationId}/staff` | Create recruiter or hiring manager |

Create organization: `{"name":"AmbiDer","slug":"ambider","plan":"STARTER"}`.  
Provision staff: `{"name":"Recruiter One","email":"recruiter@ambider.com","temporaryPassword":"ChangeMe12345!","role":"RECRUITER"}`.

## Jobs — `/api/jobs`

| Method | Path | Access | Purpose |
|---|---|---|---|
| POST | `/` | Recruiter | Create job in the recruiter's organization |
| GET | `/` | Authenticated | Tenant jobs for staff; open jobs for candidates |
| GET | `/published` | Authenticated | Paginated open jobs; Redis cached |
| GET | `/{id}` | Authenticated | Job detail |
| PUT | `/{id}` | Recruiter, Super Admin | Update job |
| DELETE | `/{id}` | Recruiter, Super Admin | Soft archive job |

Create job:
```json
{
  "title":"Java Backend Engineer",
  "description":"Build secure Spring Boot APIs and integrations.",
  "requiredSkills":["Java","Spring Boot","PostgreSQL","Redis"],
  "location":"Noida / Hybrid",
  "employmentType":"FULL_TIME",
  "experienceMin":1,
  "experienceMax":4,
  "salaryMin":600000,
  "salaryMax":1200000,
  "currency":"INR",
  "status":"OPEN"
}
```

## Candidates — `/api/candidates`

| Method | Path | Access | Purpose |
|---|---|---|---|
| GET | `/me` | Candidate | Current profile |
| PUT | `/me` | Candidate | Update profile |
| GET | `/` | Recruiter, Hiring Manager, Super Admin | Tenant-scoped search with `name`, `skills`, `status`, `page`, `size` |
| GET | `/{id}` | Candidate owner or organization staff with application access | Candidate detail |

## Applications — `/api/applications`

| Method | Path | Access | Purpose |
|---|---|---|---|
| POST | `/` | Candidate | Apply to an open job |
| GET | `/` | Authenticated | Candidate's applications or staff tenant applications |
| GET | `/{id}` | Owner or tenant staff | Detail |
| GET | `/job/{jobId}` | Recruiter, Hiring Manager, Super Admin | Applications for a job |
| GET | `/candidate/{candidateId}` | Candidate owner or tenant staff | Candidate application history |
| PUT | `/{id}/status` | Recruiter, Hiring Manager, Super Admin | Progress/reject/hire application |
| POST | `/{id}/screen` | Recruiter, Hiring Manager, Super Admin | Queue AI resume screening |
| DELETE | `/{id}` | Application owner / authorized staff | Candidate withdraws; tenant staff may remove the record |

Candidate apply request: `{"jobId":"<job-uuid>","coverLetter":"...","source":"DIRECT"}`.

Status enum: `APPLIED`, `SCREENED`, `SHORTLISTED`, `INTERVIEW`, `HIRED`, `REJECTED`, `WITHDRAWN`.

Allowed transitions are enforced in `ApplicationStatusPolicy`; terminal statuses cannot be moved backwards. Create an offer after the application is set to `HIRED`.

## Resumes — `/api/resume` and `/api/resumes`

| Method | Path | Access | Purpose |
|---|---|---|---|
| POST | `/{candidateId}/upload` | Candidate owner or organization staff with candidate application access | Multipart upload; field name `resume`; PDF / DOCX |
| GET | `/{resumeId}/download` | Candidate owner or authorized tenant staff | Download resume |
| GET | `/candidate/{candidateId}/latest` | Candidate owner or authorized tenant staff | Inline latest resume |

Max file size defaults to 10 MB. File bytes are stored privately; parsed text is retained for AI screening. Do not make storage root public.

## Screening — `/api/screening`

| Method | Path | Access | Purpose |
|---|---|---|---|
| GET | `/` | Recruiter, Hiring Manager, Super Admin | Paginated screening results |

Screening request is `POST /api/applications/{applicationId}/screen`. It publishes the application ID to RabbitMQ and returns the application resource; the result updates asynchronously.

## Interviews — `/api/interviews`

| Method | Path | Access | Purpose |
|---|---|---|---|
| POST | `/` | Recruiter, Hiring Manager | Schedule interview for a screened / shortlisted application |
| GET | `/` | Candidate owner / organization staff / Super Admin | Candidate-owned or tenant interview list |
| GET | `/{id}` | Candidate owner or tenant staff | Detail |
| PUT | `/{id}` | Recruiter, Hiring Manager, Super Admin | Update schedule/details |
| PUT | `/{id}/cancel` | Recruiter, Hiring Manager, Super Admin | Cancel |
| POST | `/{id}/feedback` | Assigned interviewer / Super Admin | Submit scorecard |
| GET | `/{id}/feedback` | Candidate owner or tenant staff | Read scorecards |
| DELETE | `/{id}` | Recruiter, Super Admin | Delete interview |

Create interview:
```json
{
  "applicationId":"<application-uuid>",
  "interviewerUserId":"<staff-user-uuid>",
  "scheduledAt":"2027-01-15T09:30:00Z",
  "mode":"ONLINE",
  "meetingLink":"https://meet.example.com/room",
  "timezone":"Asia/Kolkata",
  "notes":"Technical round"
}
```

Feedback: `{"score":8.5,"feedback":"Strong problem solving and Java fundamentals.","recommendation":"YES"}`. Score range: 0–10.

## Offers — `/api/offers`

| Method | Path | Access | Purpose |
|---|---|---|---|
| POST | `/` | Recruiter | Create draft for a HIRED application in the recruiter's organization |
| GET | `/` | Candidate owner / tenant staff | List own or tenant offers |
| PUT | `/{id}/status` | Recruiter / Super Admin / candidate owner | Staff sends or withdraws; candidate accepts or declines |

Status: `DRAFT`, `SENT`, `ACCEPTED`, `DECLINED`, `EXPIRED`, `WITHDRAWN`.

## Notifications — `/api/notifications`

| Method | Path | Access | Purpose |
|---|---|---|---|
| POST | `/` | Authenticated | Create notification for caller only |
| GET | `/` | Authenticated | Paginated current-user inbox |
| GET | `/unread` | Authenticated | Unread count |
| PUT | `/{id}/read` | Owner | Mark one read |
| PUT | `/read/all` | Authenticated | Mark all read |
| DELETE | `/{id}` | Owner | Delete one |
| DELETE | `/delete/all` | Authenticated | Delete all own notifications |

## User administration — `/api/users`

Super Admin only.

| Method | Path | Purpose |
|---|---|---|
| GET | `/` | List users globally or filtered by organization UUID |
| PUT | `/{userId}/active` | Activate/deactivate a user; deactivation revokes refresh tokens |

## Dashboard and Audit

- `GET /api/dashboard/stats` — Recruiter, Hiring Manager, Super Admin; tenant metrics for jobs, applications, stages, scheduled interviews and current user's unread notifications.
- `GET /api/admin/audit` — Super Admin; paginated platform audit records.

## Infrastructure / health

- `GET /actuator/health` — liveness / component health.
- `GET /actuator/health/readiness` — readiness probe.
- `GET /actuator/prometheus` — Prometheus scrape endpoint; protect at the ingress if exposed publicly.


### Password recovery

`POST /api/auth/password/forgot` body: `{"email":"candidate@example.com"}`. The API always returns the same generic response regardless of whether the account exists. If the account is active and SMTP is enabled, an email is sent with a 30-minute one-time link to `FRONTEND_BASE_URL/reset-password?token=...`. `POST /api/auth/password/reset` body: `{"token":"...","newPassword":"AtLeast10Characters"}`. On success, the token is consumed and all refresh tokens for that user are revoked. Configure SMTP and `FRONTEND_BASE_URL` to activate the email-based flow.


### User administration (Super Admin)

- `GET /api/users?organizationId={uuid}&page=0&size=20` lists users globally or for one organization.
- `PUT /api/users/{userId}/active` body: `{"active":false}` deactivates an account and revokes its refresh tokens. Existing access JWTs remain valid until their short expiry (15 minutes by default). A Super Admin cannot deactivate their own account.
