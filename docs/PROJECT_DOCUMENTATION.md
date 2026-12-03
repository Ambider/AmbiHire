# AmbiHire – Project Documentation

**Project Name:** AmbiHire  
**Organization:** AmbiDer  
**Project Category:** AI-Powered Recruitment & Talent Acquisition System  
**Product Type:** SaaS-based Applicant Tracking System (ATS)  
**Documentation Version:** 1.0  
**Project Status:** Development / Planning  

---

# 1. Project Introduction

## 1.1 About the Project

AmbiHire is an AI-enabled Recruitment and Talent Acquisition platform developed under AmbiDer. The platform is designed to simplify and automate recruitment operations by providing a centralized environment for managing job openings, candidates, applications, resume screening, interviews, evaluations, and hiring decisions.

Traditional recruitment processes often depend on spreadsheets, emails, and disconnected tools. AmbiHire aims to bring these activities together into a unified platform.

The system combines recruitment management workflows with AI-assisted capabilities to improve candidate discovery, resume analysis, and hiring efficiency.

## 1.2 Project Vision

To develop an intelligent, scalable, and user-friendly recruitment ecosystem that enables organizations to attract, evaluate, and hire suitable candidates through centralized management and AI-assisted decision-making.

## 1.3 Project Objectives

- Centralize recruitment activities.
- Simplify job posting and application management.
- Reduce manual resume screening efforts.
- Provide AI-assisted candidate-job matching.
- Improve recruiter and hiring manager collaboration.
- Maintain structured interview and evaluation processes.
- Provide real-time visibility into recruitment progress.
- Improve candidate experience and application transparency.
- Support secure and scalable organizational recruitment.

---

# 2. Problem Statement

Organizations face several challenges when managing recruitment through traditional methods.

### Major Problems

1. **Manual Recruitment:** Recruiters spend significant time managing applications and reviewing resumes manually.

2. **Scattered Information:** Candidate details, job descriptions, and recruitment decisions are distributed across multiple platforms.

3. **Inefficient Screening:** Identifying suitable candidates from large application volumes is time-consuming.

4. **Poor Coordination:** Recruiters and hiring managers often face difficulties coordinating interviews and sharing feedback.

5. **Lack of Transparency:** Candidates may not receive timely updates about their application status.

6. **Limited Analytics:** Organizations lack centralized insights into recruitment performance.

### Proposed Solution

AmbiHire provides an integrated recruitment management system with structured hiring workflows, centralized candidate records, interview management, and AI-assisted recruitment intelligence.

---

# 3. Project Scope

## 3.1 Included Scope

The proposed initial product scope includes:

- User authentication and authorization.
- Organization and user management.
- Job creation and publishing.
- Candidate registration and profile management.
- Resume uploads and document management.
- Job applications and application tracking.
- AI-assisted resume screening.
- Candidate shortlisting.
- Interview scheduling and evaluation.
- Hiring manager feedback.
- Offer management.
- Recruitment dashboards and analytics.
- Administrative management.

## 3.2 Future Scope

The following capabilities can be introduced in later development phases:

- Campus recruitment.
- Employee referral management.
- Advanced candidate CRM and talent pools.
- Semantic candidate search.
- Advanced recruitment intelligence.
- Onboarding integrations.
- HRMS/HCM integrations.
- Advanced workforce and talent management.

---

# 4. User Roles and Responsibilities

AmbiHire is designed around four primary user roles.

## 4.1 Candidate

Candidates interact with the platform to explore opportunities and manage their applications.

Responsibilities:

- Register and log in.
- Create and update profiles.
- Upload resumes.
- Browse available jobs.
- Apply for job openings.
- Track application status.
- Receive interview notifications.
- View application updates.

## 4.2 Recruiter / HR

Recruiters manage the recruitment lifecycle.

Responsibilities:

- Create and publish job openings.
- Define job requirements.
- View candidate applications.
- Review resumes.
- Use AI-assisted screening insights.
- Shortlist candidates.
- Schedule interviews.
- Manage application statuses.
- Prepare and manage offers.

## 4.3 Hiring Manager

Hiring managers participate in candidate evaluation and selection.

Responsibilities:

- Review shortlisted candidates.
- Access candidate profiles.
- Participate in interviews.
- Submit interview feedback.
- Complete evaluation scorecards.
- Provide hiring recommendations.
- Record selection decisions.

## 4.4 Super Admin

The Super Admin manages platform-level administration.

Responsibilities:

- Manage organizations.
- Manage user accounts.
- Configure roles and permissions.
- Manage platform settings.
- Configure workflows and branding.
- Manage integrations.
- Review administrative audit records.

---

# 5. Functional Requirements

## 5.1 Authentication Module

The system should provide:

- User registration.
- User login and logout.
- Secure password storage.
- Authentication token management.
- Role-based authorization.
- Password recovery.
- Protected API endpoints.

## 5.2 Job Management Module

The system should allow authorized recruiters to:

- Create job openings.
- Update job details.
- Define skills and qualifications.
- Specify experience requirements.
- Publish and close job openings.
- View applications associated with jobs.

## 5.3 Candidate Management Module

The system should support:

- Candidate registration.
- Profile creation.
- Personal and professional details.
- Resume uploads.
- Skills and experience management.
- Application history.
- Candidate profile updates.

## 5.4 Application Management Module

The system should allow:

- Applying for published jobs.
- Viewing submitted applications.
- Tracking application status.
- Reviewing applications.
- Shortlisting candidates.
- Recording rejection or selection decisions.

## 5.5 Resume Screening Module

The system should support:

- Resume document processing.
- Information extraction.
- Skill identification.
- Experience extraction.
- Job requirement comparison.
- AI-assisted candidate matching.
- Explainable screening insights.

## 5.6 Interview Management Module

The system should provide:

- Interview scheduling.
- Interview details management.
- Interview status tracking.
- Interviewer assignment.
- Evaluation scorecards.
- Structured feedback.

## 5.7 Offer Management Module

The system should support:

- Preparing candidate offers.
- Recording offer details.
- Managing offer statuses.
- Tracking offer acceptance or rejection.

## 5.8 Dashboard and Analytics

The system should provide relevant dashboards for authorized users.

Examples:

- Total job openings.
- Total applications.
- Shortlisted candidates.
- Interviews scheduled.
- Selected candidates.
- Recruitment pipeline statistics.

---

# 6. System Architecture

## 6.1 Architecture Overview

AmbiHire is planned around a modular application architecture consisting of frontend, backend, database, file storage, and AI capabilities.

```text
                 USERS
                   |
                   v
          REACT FRONTEND
                   |
                   v
            REST API LAYER
                   |
                   v
          SPRING BOOT BACKEND
                   |
          +--------+---------+
          |        |         |
          v        v         v
       AUTH     BUSINESS   AI SERVICE
       MODULE    MODULE       |
          |        |          |
          +--------+----------+
                   |
                   v
              DATABASE
             POSTGRESQL
                   |
                   v
             FILE STORAGE
          CLOUDINARY / AWS S3
```

The diagram represents the proposed logical architecture. Actual service boundaries and integrations should be documented after implementation decisions are finalized.

## 6.2 Frontend Architecture

The frontend is responsible for:

- User interfaces.
- Form handling.
- Dashboard rendering.
- API communication.
- Client-side navigation.
- Role-specific screens.
- Application state management.

## 6.3 Backend Architecture

The backend manages:

- Authentication and authorization.
- Business logic.
- Recruitment workflows.
- Database operations.
- API endpoints.
- Notifications.
- External service integrations.

## 6.4 Backend Layered Architecture

```text
Controller Layer
       |
       v
Service Layer
       |
       v
Repository Layer
       |
       v
Database
```

**Controller:** Handles incoming HTTP requests.

**Service:** Implements business rules and application logic.

**Repository:** Handles database operations.

**Entity:** Represents persistent database objects.

**DTO:** Transfers structured data between API layers and clients.

---

# 7. Technology Stack

The planned technology direction is:

| Layer | Technology |
|---|---|
| Frontend | React.js |
| Programming Language | JavaScript |
| Backend | Java 21 |
| Backend Framework | Spring Boot 3.x |
| API Architecture | REST APIs |
| Database | PostgreSQL |
| ORM | Spring Data JPA / Hibernate |
| Authentication | Spring Security + JWT |
| Password Security | BCrypt |
| AI Integration | Python, NLP, LLM APIs |
| File Storage | Cloudinary / AWS S3 |
| API Testing | Postman |
| API Documentation | Swagger / OpenAPI |
| Build Tool | Maven |
| Version Control | Git and GitHub |
| Containerization | Docker |
| Testing | JUnit and Mockito |

**Note:** This is the proposed implementation stack, not a declaration that every technology or integration has already been implemented.

---

# 8. Database Design

The database is intended to use a relational model with PostgreSQL.

## 8.1 Proposed Core Entities

| Entity | Purpose |
|---|---|
| Organization | Stores organization information |
| User | Stores user account details |
| Role | Defines system roles |
| Candidate | Stores candidate profiles |
| Job | Stores job opening information |
| Resume | Stores resume metadata and file references |
| Application | Connects candidates with job openings |
| Interview | Stores interview information |
| Evaluation | Stores interview feedback and scores |
| Offer | Stores employment offer information |
| Notification | Stores notification information |

## 8.2 Important Relationships

- An organization can have multiple users.
- A candidate can submit multiple applications.
- A job can receive multiple applications.
- An application belongs to a candidate and a job.
- An application can have interview records.
- An interview can have evaluation records.
- An application can be associated with an offer.

The final schema, cardinalities, constraints, and indexing strategy must be confirmed during database design.

---

# 9. API Documentation Structure

The backend is expected to expose RESTful APIs.

## 9.1 Proposed API Modules

| Module | Base Endpoint |
|---|---|
| Authentication | `/api/auth` |
| Users | `/api/users` |
| Organizations | `/api/organizations` |
| Jobs | `/api/jobs` |
| Candidates | `/api/candidates` |
| Resumes | `/api/resumes` |
| Applications | `/api/applications` |
| Interviews | `/api/interviews` |
| Offers | `/api/offers` |
| Notifications | `/api/notifications` |
| Dashboard | `/api/dashboard` |

## 9.2 API Design Principles

- Use appropriate HTTP methods.
- Follow REST conventions.
- Validate incoming request data.
- Implement consistent response structures.
- Handle errors centrally.
- Protect restricted endpoints.
- Use pagination for large datasets.
- Document APIs through OpenAPI/Swagger.

These are proposed API namespaces and design conventions. Actual endpoint contracts should be maintained separately in the API documentation.

---

# 10. AI Integration

AI is intended to assist recruiters rather than independently make hiring decisions.

## 10.1 Resume Parsing

Extract structured information from resumes, including:

- Candidate name and contact details.
- Educational qualifications.
- Technical skills.
- Professional experience.
- Certifications.
- Projects.

## 10.2 Skill Extraction

Identify relevant skills and map them against job requirements.

## 10.3 Candidate-Job Matching

Compare candidate profiles and job descriptions using relevant information.

Potential matching dimensions:

- Technical skills.
- Work experience.
- Educational qualifications.
- Required competencies.
- Relevant project experience.

## 10.4 AI Job Description Assistance

Assist recruiters in generating and improving job descriptions.

## 10.5 Explainable AI

Provide understandable reasons behind AI-assisted recommendations.

Recruiters must retain control over final shortlisting, rejection, and hiring decisions.

---

# 11. Security and Authentication

Security is a core requirement because the platform processes personal and professional candidate information.

## 11.1 Authentication

- Secure login.
- JWT-based authentication, if adopted.
- Password hashing using BCrypt.
- Token validation.
- Secure logout and token lifecycle management.

## 11.2 Authorization

Role-based permissions should ensure that users access only the functionality and information authorized for their roles.

## 11.3 Data Protection

- Protect candidate information.
- Secure uploaded documents.
- Keep credentials outside source control.
- Validate uploaded file types and sizes.
- Restrict access to sensitive records.
- Maintain appropriate audit logs.
- Apply data retention policies.

---

# 12. Development Workflow

The project will follow Git-based collaborative development.

## 12.1 Branching Strategy

```text
main
  |
  └── develop
        |
        ├── feature/authentication
        ├── feature/job-management
        ├── feature/candidate-management
        ├── feature/resume-screening
        └── feature/interview-management
```

## 12.2 Development Process

1. Understand assigned requirements.
2. Create a feature branch.
3. Implement the assigned module.
4. Test the implementation.
5. Commit changes.
6. Push changes to GitHub.
7. Create a Pull Request.
8. Complete code review.
9. Merge approved changes.

## 12.3 Commit Convention

Examples:

```text
feat: implement user authentication
feat: add job management module
fix: resolve application status issue
docs: update API documentation
refactor: improve service layer structure
test: add candidate service tests
chore: update project dependencies
```

---

# 13. Testing Strategy

The system should undergo multiple levels of testing.

## 13.1 Unit Testing

Test individual services, methods, and components.

## 13.2 Integration Testing

Validate interactions between:

- Controllers and services.
- Services and repositories.
- Backend and database.
- Backend and external integrations.

## 13.3 API Testing

Validate:

- HTTP status codes.
- Request validation.
- Response structures.
- Authentication.
- Authorization.
- Error handling.

## 13.4 End-to-End Testing

Test complete recruitment journeys, from candidate registration and job application through interview and offer management.

## 13.5 Security Testing

Validate access controls, input handling, file upload security, and sensitive data protection.

---

# 14. Deployment Strategy

The deployment process should support separate frontend and backend environments.

Potential deployment components:

- Frontend hosting: Vercel or equivalent.
- Backend hosting: Cloud hosting or container-based deployment.
- Database: Managed PostgreSQL.
- File storage: Cloudinary or AWS S3.
- Containerization: Docker.
- CI/CD: Automated build, testing, and deployment pipelines.

Actual hosting providers and deployment configurations should be documented once approved.

---

# 15. Development Roadmap

| Phase | Development Focus |
|---|---|
| Phase 1 | Authentication and role management |
| Phase 2 | Job management and candidate applications |
| Phase 3 | Recruiter workspace and application pipeline |
| Phase 4 | Interviews and hiring manager feedback |
| Phase 5 | Notifications and offer management |
| Phase 6 | AI resume parsing and candidate matching |
| Phase 7 | Analytics and reporting |
| Phase 8 | Testing, optimization, and deployment |

---

# 16. Expected Outcomes

AmbiHire aims to deliver:

- Centralized recruitment management.
- Improved recruiter productivity.
- More structured candidate evaluation.
- Reduced manual resume review effort.
- Better collaboration between recruiters and hiring managers.
- Improved application tracking.
- Explainable AI-assisted recruitment insights.
- Better visibility into hiring operations.

---

# 17. Conclusion

AmbiHire aims to modernize recruitment by combining centralized Applicant Tracking System capabilities with intelligent recruitment assistance.

Through structured workflows, role-based access, AI-assisted resume screening, and recruitment analytics, the platform is designed to help organizations improve hiring efficiency while maintaining human accountability and candidate privacy.

**AmbiHire – Smarter Hiring. Better Talent. Faster Decisions.**

---

**Document Owner:** AmbiDer Development Team  
**Project:** AmbiHire  
**Document Type:** Technical and Functional Project Documentation