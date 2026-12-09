# AmbiHire AI Service

A modular Python/FastAPI service for AI capabilities used by the AmbiHire recruitment platform.

## Architecture

- React frontend communicates with the Java Spring Boot application.
- Spring Boot remains the main application backend and calls this AI service when an AI capability is required.
- FastAPI exposes AI module APIs.
- Each capability lives in its own module with its own router, schemas, service logic and tests.

This is an initial scaffold. Most module implementations are intentionally TODOs.

## Project structure

```text
app/
  main.py
  api/
    router.py
  core/
    config.py
    logging.py
    exceptions.py
  modules/
    resume_parser/
    skill_extraction/
    candidate_matching/
    jd_generator/
    candidate_summary/
    interview_kit/
    semantic_search/
    recruitment_analytics/
    talent_rediscovery/
    anomaly_detection/
  shared/
    llm/
    text_processing/
    file_processing/
tests/
```

## Local setup

Python 3.11+ recommended.

```bash
python -m venv .venv
# Windows PowerShell:
.venv\Scripts\Activate.ps1
# macOS/Linux:
source .venv/bin/activate

pip install -r requirements.txt
copy .env.example .env   # Windows
# cp .env.example .env   # macOS/Linux

uvicorn app.main:app --reload
```

Open:
- API docs: http://127.0.0.1:8000/docs
- Health: http://127.0.0.1:8000/health

## Development rules

1. Keep API route handling in `router.py`.
2. Keep feature logic in `service.py`.
3. Define request/response contracts in `schemas.py`.
4. Keep module-specific helpers inside that module.
5. Put genuinely reusable code in `app/shared/`; avoid coupling modules to each other.
6. Add tests under `tests/` for every new behaviour.
7. Do not commit `.env`, API keys, candidate resumes or real personal data.
8. Agree final integration contracts with the Spring Boot owner as product workflows become clear.

## Current status

The module folders and API registration are scaffolding only. Implement and test each module incrementally. Candidate matching may use the teammate's ZIP as a reference, but this repository is designed to remain independently maintainable.
