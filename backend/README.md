# AmbiHire Backend

A Java 21 / Spring Boot 4.2 modular-monolith backend for AmbiHire, the SaaS Applicant Tracking System described in the supplied project documentation and architecture diagrams.

**Build:** Maven  
**Runtime:** Java 21  
**Database:** PostgreSQL  
**Cache + distributed rate counter:** Redis  
**Background work:** RabbitMQ  
**API:** REST + OpenAPI / Swagger UI  
**Deployment sample:** Docker Compose + Nginx reverse proxy / load balancer

> This is a complete, runnable backend foundation for the core ATS lifecycle and infrastructure integrations described below. It is not a claim that external provider accounts, a separate FastAPI AI service, production TLS, database replication, or a full security/compliance audit have already been provisioned. Those require your infrastructure credentials and deployment environment.

## 1. Architecture

The application is a **modular monolith**: one Spring Boot deployable and one PostgreSQL database, organized by business capability. Modules communicate through application services and domain IDs; AI screening is handed to RabbitMQ so it can run asynchronously and be consumed by multiple application instances.

```text
React + Vite
    |
Cloudflare / DNS (your edge configuration)
    |
Nginx (least-connection upstream)
    |--------------------------|
Spring Boot API 1          Spring Boot API 2
    |--------------------------|
    |             |             |
PostgreSQL      Redis        RabbitMQ
    |             |             |
ATS records   Cache +      Screening queue
              rate limits       |
                         Screening consumer
                                |
                         FastAPI AI service

Resume binaries: local shared volume OR AWS S3
Email: optional SMTP adapter
```

### Modules

| Module | Responsibility |
|---|---|
| `identity` | Candidate registration, login, refresh-token rotation, logout, profile |
| `organization` | Organization provisioning and recruiter / hiring-manager accounts |
| `candidates` | Candidate profile and tenant-scoped candidate search |
| `jobs` | Job creation, publishing, listing, editing and archiving |
| `applications` | Apply, application tracking, status transitions and withdrawal |
| `resumes` | PDF/DOCX upload, text extraction, private storage and download authorization |
| `screening` | RabbitMQ screening producer/consumer and FastAPI matching client |
| `interviews` | Scheduling, cancellation, interviewer assignment and evaluation scorecards |
| `offers` | Drafting, sending, acceptance, decline and withdrawal |
| `notifications` | In-app notifications, unread count, read/delete and optional email |
| `analytics` | Recruitment dashboard aggregation |
| `audit` | Administrative audit event history |

The older `ATS_API_Documentation.md` described a Node.js/MongoDB implementation. The new backend keeps the familiar `/api/...` route families where appropriate, but uses PostgreSQL, UUID IDs, pagination, a consistent `{success,message,data,timestamp}` envelope, and the roles in the current project documentation. See `docs/api-overview.md` for the new contracts.

## 2. Technology choices

- Java 21 and Spring Boot 4.2.0.
- Spring MVC, Spring Data JPA, Hibernate and Flyway.
- PostgreSQL 17 in the local Compose example.
- Spring Security resource-server JWT validation and BCrypt (strength 12).
- Short-lived access JWTs (15 minutes by default) and opaque rotating refresh tokens (7 days by default). Refresh tokens are SHA-256 hashed in the database and sent in an HttpOnly cookie.
- Redis for shared request counters and Spring Cache. Published job list cache TTL: 2 minutes.
- RabbitMQ durable quorum queue for AI screening requests.
- Tika for PDF/DOCX text extraction.
- Local private file storage or AWS SDK v2 S3 adapter.
- Springdoc OpenAPI / Swagger UI.
- Micrometer + Prometheus endpoint.

## 3. Prerequisites

For local development:

- JDK 21+
- Maven 3.9+ (the checked-in `mvnw` bootstraps Maven 3.10.2 if not already installed)
- Docker Engine + Docker Compose plugin

## 4. Run locally

### Option A — start infrastructure with Docker Compose

1. Copy `.env.example` to `.env`.
2. Generate a private JWT secret:

   ```bash
   openssl rand -base64 48
   ```

3. Replace `JWT_SECRET_BASE64`, `POSTGRES_PASSWORD`, `RABBITMQ_PASSWORD`, and `BOOTSTRAP_ADMIN_PASSWORD` in `.env`. Keep `BOOTSTRAP_ADMIN_ENABLED=true` only for initial platform-admin creation.
4. For a local frontend on Vite, keep `CORS_ALLOWED_ORIGINS=http://localhost:5173` (add any other exact frontend origin you use).
5. Start services:

   ```bash
   docker compose up -d --build
   ```

6. API base URL is `http://localhost:8080`. Health: `http://localhost:8080/actuator/health`. Swagger: `http://localhost:8080/swagger-ui.html`.

The Compose file starts PostgreSQL, Redis, RabbitMQ, two identical Spring Boot instances, and Nginx. The Nginx port is mapped to `HTTP_PORT` (default `8080`). The app containers are internal-only; clients reach them through Nginx.

### Option B — run the application from your IDE

Start PostgreSQL, Redis and RabbitMQ locally (or with your own Compose file), then set the equivalent variables from `.env.example`. Run:

```bash
./mvnw spring-boot:run
```

Windows:

```powershell
.\mvnw.cmd spring-boot:run
```

The default datasource points to `localhost:5432/ambihire`, Redis to `localhost:6379`, and RabbitMQ to `localhost:5672`.

### Bootstrap the first Super Admin

The `BootstrapAdminRunner` creates the platform organization and one Super Admin only when all of these are true:

- `BOOTSTRAP_ADMIN_ENABLED=true`
- a password of at least 12 characters is configured
- the configured email does not already exist

After the first successful bootstrap, set `BOOTSTRAP_ADMIN_ENABLED=false` and redeploy. Do not use the example credentials in production.

## 5. First-time SaaS setup

1. Log in with the bootstrap Super Admin account using `POST /api/auth/login`.
2. Create an organization using `POST /api/organizations`.
3. Provision a `RECRUITER` and/or `HIRING_MANAGER` through `POST /api/organizations/{organizationId}/staff`.
4. Staff members log in and create jobs.
5. Candidates self-register through `POST /api/auth/register`, build their profile and upload a resume.
6. Candidates apply to open jobs.
7. Recruiters request AI screening for applications. The worker writes score and explanation back to the application.
8. Recruiters / hiring managers shortlist, schedule interviews and enter evaluation feedback.
9. Mark the selected application `HIRED`, create an offer, then move the offer to `SENT`. The candidate can accept or decline.

Public registration **always creates a CANDIDATE**. The request cannot create a recruiter, hiring manager or Super Admin. Staff accounts are provisioned by a Super Admin for a specific organization.

## 6. API summary

| Feature | Routes |
|---|---|
| Auth | `/api/auth/register`, `/login`, `/refresh`, `/logout`, `/profile`, `/password/forgot`, `/password/reset` |
| Organizations (Super Admin) | `/api/organizations` and `/{organizationId}/staff` |
| User administration (Super Admin) | `/api/users` and `/{userId}/active` |
| Jobs | `/api/jobs`, `/api/jobs/published`, `/api/jobs/{id}` |
| Candidates | `/api/candidates/me`, `/api/candidates`, `/api/candidates/{id}` |
| Applications | `/api/applications`, `/api/applications/{id}`, `/api/applications/job/{jobId}`, `/api/applications/candidate/{candidateId}` |
| Screening | `POST /api/applications/{id}/screen`, `GET /api/screening` |
| Resumes | `POST /api/resume/{candidateId}/upload`, `/api/resumes/{resumeId}/download` |
| Interviews | `/api/interviews`, `/{id}`, `/{id}/cancel`, `/{id}/feedback` |
| Offers | `/api/offers`, `/{id}/status` |
| Notifications | `/api/notifications`, `/unread`, `/{id}/read`, `/read/all` |
| Dashboard | `/api/dashboard/stats` |
| Audit | `/api/admin/audit` |

Detailed request examples and role permissions are in [`docs/api-overview.md`](docs/api-overview.md). An importable Postman collection is in [`docs/postman/AmbiHire-Backend.postman_collection.json`](docs/postman/AmbiHire-Backend.postman_collection.json). Swagger UI is generated from the running application at `/swagger-ui.html`.

## 7. Authentication contract

Send the access token on protected APIs:

```http
Authorization: Bearer <accessToken>
```

`POST /api/auth/login` returns a JSON `token` and `accessToken` (same JWT for compatibility) and sets `ambihire_refresh` as an HttpOnly cookie. The frontend should keep the access token in memory and send the refresh cookie with credentials enabled when calling `/api/auth/refresh`:

```javascript
await axios.post(`${API_URL}/api/auth/refresh`, {}, { withCredentials: true });
```

Password recovery uses a one-time, hashed database token that expires after 30 minutes. `POST /api/auth/password/forgot` always returns a generic response; if the account exists and SMTP is enabled, the user receives a link at `FRONTEND_BASE_URL/reset-password?token=...`. `POST /api/auth/password/reset` consumes the token and revokes that account's refresh sessions.

`SameSite=Strict` is the default cookie setting. For a frontend hosted on a different site (not merely a different subdomain), configure the cookie policy for that deployment (usually `SameSite=None; Secure`) and update the controller before enabling cross-site refresh cookies. HTTPS is mandatory for secure production cookies.

## 8. Redis rate limiting and caching

The `RateLimitFilter` uses Redis counters shared by all Spring Boot instances:

- Login, registration, refresh and password recovery: 5 requests per minute per source IP.
- Other API requests: 120 requests per minute per authenticated user, or per IP for anonymous requests.
- Headers: `X-RateLimit-Limit`, `X-RateLimit-Remaining`, and `Retry-After` on HTTP 429.
- Health, Swagger and OpenAPI routes are excluded.
- Redis failure is fail-open (the request proceeds and a warning is logged), to avoid turning a Redis outage into a total API outage. For stricter environments, change this policy deliberately.

Redis caching is active for published job pages (`publishedJobs`, 2-minute TTL). Do not cache candidate PII, resume content, access tokens or sensitive dashboard data without evaluating tenant isolation and invalidation first.

## 9. AI service contract

The Java backend does not embed Python or attempt to run the FastAPI model. It calls the separately deployed AI service configured by `AI_BASE_URL`.

Expected request:

```http
POST {AI_BASE_URL}/api/v1/matching/score
Content-Type: application/json
X-API-Key: <optional AI_API_KEY>
```

```json
{
  "resume_text": "Extracted resume text...",
  "job": {
    "title": "Java Backend Engineer",
    "description": "Build APIs...",
    "required_skills": ["Java", "Spring Boot", "PostgreSQL"]
  }
}
```

Expected response (either directly or wrapped in `data`):

```json
{
  "score": 87.5,
  "summary": "Strong Java and Spring experience; production Kafka experience is not evident."
}
```

The score must be numeric from 0 to 100. `AI_ENABLED` defaults to `false`; with AI disabled, the queue consumer marks the screening attempt `FAILED` with a clear configuration message. Enable only after the FastAPI endpoint is deployed and reachable from the backend network. See [`docs/ai-service-contract.md`](docs/ai-service-contract.md).

## 10. File storage

Default: private local storage under `STORAGE_ROOT` (in Compose this is `/app/storage` backed by the shared `uploads_data` volume). Resume downloads pass through authenticated endpoints; do not expose the storage directory as a public static directory.

For S3:

```env
STORAGE_PROVIDER=s3
S3_BUCKET=your-private-bucket
S3_REGION=ap-south-1
S3_ACCESS_KEY=...
S3_SECRET_KEY=...
```

For S3-compatible storage, also set `S3_ENDPOINT`. Keep the bucket private and use least-privilege credentials. The storage interface isolates the resume module from the provider, so a Cloudinary adapter can be added without changing application workflows. **Cloudinary upload integration is not included in this Java archive**; local storage and AWS S3 are implemented.

## 11. Deployment and scaling

### Docker Compose on a VPS / Dokploy

- Use the repository as a Docker Compose application.
- Provision `.env` on the VPS; do not commit it.
- Set a strong `JWT_SECRET_BASE64`, PostgreSQL and RabbitMQ passwords, allowed CORS origins, and SMTP mail (including `MAIL_SMTP_AUTH` / `MAIL_STARTTLS`) and S3 variables.
- Attach a persistent volume for PostgreSQL and resume files (unless S3 is enabled); keep Redis and RabbitMQ volumes persistent.
- Expose only Nginx through the public ingress. Do not expose PostgreSQL, Redis, RabbitMQ management, or backend container ports publicly.
- Terminate TLS at Cloudflare / Dokploy / an ingress proxy and forward the original host and HTTPS protocol.
- Set `SPRING_PROFILES_ACTIVE=prod` for the Dokploy/VPS deployment (the checked-in `.env.example` defaults to `local` for HTTP localhost testing).
- Ensure `REFRESH_COOKIE_SECURE=true`, `BOOTSTRAP_ADMIN_ENABLED=false`, and `AI_ENABLED` reflects the actual service state.

Nginx uses `least_conn` across `app-1` and `app-2`; both app instances use the same PostgreSQL, Redis, RabbitMQ and upload volume. Because rate-limit counters and application queues are externalized, either replica can accept requests or consume queued screening work.

### Important PostgreSQL availability note

The included Compose file intentionally starts **one PostgreSQL primary**. Your diagram shows a primary + replica; a proper production read replica requires PostgreSQL streaming replication or a managed PostgreSQL HA product, backup/restore testing and monitoring. This repository does not silently pretend a second PostgreSQL container is a healthy replica. Configure the replica at the database infrastructure layer before adding read/write routing in the app.

### Nginx and Cloudflare

Cloudflare provides DNS, WAF, edge rate limiting and CDN at the edge. The included Nginx handles origin reverse proxying and load balancing. The application-level Redis limiter protects requests that reach the Spring Boot cluster. Keep both layers enabled; they serve different purposes. Nginx forwards its immediate peer address as `X-Forwarded-For` to prevent clients spoofing that header. When Cloudflare is in front, restrict origin access to Cloudflare and configure Nginx real-IP handling with the current trusted Cloudflare IP ranges if you need per-client rather than per-edge-IP application limits.

## 12. Build, tests and verification

```bash
./mvnw clean verify
```

The unit tests cover the application-status transition policy and the common API envelope. The project should also be tested in an environment with Docker, PostgreSQL, Redis and RabbitMQ before production. The coding environment used to assemble this archive did not have Maven or Docker installed, so no successful Maven compile, container build, or live infrastructure smoke test is claimed here.

## 13. Production readiness checklist

- [ ] Replace all sample passwords and JWT key; store them in Dokploy secrets / an equivalent secret manager.
- [ ] Turn off bootstrap admin after first use.
- [ ] Configure HTTPS, secure refresh cookie, exact CORS origins and Cloudflare WAF rules.
- [ ] Configure PostgreSQL backup, restore drills, connection limits and managed HA/replica as required.
- [ ] Configure Redis persistence / managed Redis and monitor memory + evictions.
- [ ] Configure RabbitMQ persistence, quorum policy, alerting and dead-letter strategy.
- [ ] Configure S3 private bucket, encryption, lifecycle, least-privilege IAM and malware scanning for uploads.
- [ ] Deploy FastAPI AI service and verify the request/response contract; calibrate model scoring before recruiters use it.
- [ ] Configure SMTP credentials (the SMTP adapter is implemented) and test delivery.
- [ ] Implement and configure SMS/Twilio and Google/Outlook calendar adapters; those integrations are shown in the architecture image but are not included in this Java ZIP.
- [ ] Deploy the separate FastAPI AI service; only the Java-side client, queue, and worker integration are included here.
- [ ] Add organization data-retention, candidate consent, export and deletion policies.
- [ ] Run dependency scanning, penetration testing, load testing and backup/restore tests.
- [ ] Verify `GET /actuator/health/readiness`, `/actuator/prometheus`, logs, alerts and rollback.

## 14. Source material alignment

The modules and workflows here were derived from the supplied `PROJECT_DOCUMENTATION.md`, `ATS_API_Documentation.md`, and three AmbiHire system-design images. The implementation uses the current project doc's four roles and PostgreSQL design, while the older MiniATS API doc is treated as a compatibility reference rather than a source of truth for persistence. The diagram's PostgreSQL primary/replica concept is documented as a deployment-level follow-up; this starter Compose stack provisions one primary only.

## Provider configuration (no application-code edits)

AmbiHire keeps business logic independent from infrastructure providers. Select the deployment-wide provider with environment variables in your hosting dashboard; never commit credentials to Git.

### Database

The current persistence layer is PostgreSQL/JPA + Flyway. Point `DATABASE_URL`, `DATABASE_USERNAME`, and `DATABASE_PASSWORD` at any PostgreSQL-compatible managed service (for example Neon, Supabase PostgreSQL, or AWS RDS PostgreSQL). Use the JDBC URL supplied by that service, including its required SSL parameters (for Neon this normally includes `sslmode=require`). The database provider is selected at deployment/configuration time, not per request. Moving between database vendors requires schema migration and data transfer; changing the URL alone does not migrate data. This build does not claim MySQL/MariaDB/SQL Server support.

### Email

Set `MAIL_ENABLED=true` and choose `MAIL_PROVIDER=brevo` or `MAIL_PROVIDER=smtp`.

- `brevo`: set `BREVO_API_KEY`, `MAIL_FROM` (a verified sender), and optionally `MAIL_FROM_NAME`. Uses Brevo's HTTPS API and is suitable for hosts that block outbound SMTP.
- `smtp`: set `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD`, `MAIL_SMTP_AUTH`, and `MAIL_STARTTLS`.
- `disabled`: no messages are sent.

### Resume storage

Set `STORAGE_PROVIDER=local`, `s3`, or `supabase`.

- `local`: set `STORAGE_ROOT` to a persistent disk path. Ephemeral hosting disks can lose files on redeploy.
- `s3`: set `S3_BUCKET`, `S3_REGION`, and either workload identity or `S3_ACCESS_KEY` + `S3_SECRET_KEY`. `S3_ENDPOINT` is optional for S3-compatible services.
- `supabase`: set `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, and `SUPABASE_STORAGE_BUCKET`. Create a private bucket first. The secret/service-role key is backend-only and must never be exposed as a `VITE_` variable or sent to browsers.

**Important storage migration rule:** changing `STORAGE_PROVIDER` changes where new files are written. Existing `resumes.storage_key` values do not contain provider/bucket metadata in this version, so do not switch providers on a live installation until existing files have been migrated and verified. A production multi-provider migration requires per-file provider/bucket metadata and a background copy/verification job; it is not performed automatically by changing an environment variable.

### Runtime configuration

The same artifact can be deployed to different environments by changing environment variables. Database and provider selection are deployment-wide in this release; organization-specific provider credentials and a Super Admin settings UI are not included. Store secrets in Render/hosting secret settings, not in the database or source control.
