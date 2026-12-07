# FastAPI AI service integration contract

The FastAPI AI service is a separately deployed Python service. The Java modular monolith only owns the ATS workflow, request queue, authorization, persistence and result storage.

## Required endpoint

`POST /api/v1/matching/score`

Request headers:

- `Content-Type: application/json`
- `X-API-Key: <AI_API_KEY>` when `AI_API_KEY` is configured

Request:

```json
{
  "resume_text": "Extracted candidate resume text",
  "job": {
    "title": "Java Backend Developer",
    "description": "Design and maintain backend APIs",
    "required_skills": ["Java", "Spring Boot", "PostgreSQL"]
  }
}
```

Response (direct):

```json
{
  "score": 86.5,
  "summary": "Strong Spring Boot and relational database evidence. Kubernetes experience is not clearly shown."
}
```

or wrapped response:

```json
{
  "data": {
    "score": 86.5,
    "summary": "Strong Spring Boot and relational database evidence."
  }
}
```

`score` is required and numeric (0–100). `summary` is the human-readable screening explanation returned to recruiters. Do not use the score as an automatic hire/reject decision; recruiters and hiring managers retain final control.

## Queue lifecycle

1. Recruiter calls `POST /api/applications/{id}/screen`.
2. Application is set to `QUEUED`; its UUID is published to RabbitMQ exchange `ambihire.events`, routing key `screening.requested`, durable queue `ambihire.screening.requested`.
3. Any available Spring Boot replica may consume the message.
4. Consumer sets `PROCESSING`, loads resume text and job requirements, calls FastAPI, then persists score, explanation and `COMPLETED`.
5. On missing resume, disabled AI, timeout or provider error, the application is marked `FAILED` and an error summary is stored.
6. The recruiter can read status through `GET /api/screening` or `GET /api/applications/{id}`.

## Configuration

```env
AI_ENABLED=true
AI_BASE_URL=http://ai-service:8000
AI_API_KEY=your-private-service-key
```

Configure network-level service discovery so the backend containers can reach the FastAPI service. Never expose the AI API key to React.
