# 🚀 AmbiHire – AI-Powered Recruitment & Talent Acquisition Platform

<p align="center">
  <strong>Smarter Hiring. Better Talent. Faster Decisions.</strong>
</p>

<p align="center">
  An AI-powered Applicant Tracking System (ATS) built to streamline recruitment,
  simplify talent acquisition, and help organizations make smarter hiring decisions.
</p>

---

## 📌 Overview

**AmbiHire** is an AI-powered Recruitment and Talent Acquisition platform developed under **AmbiDer**. It aims to transform traditional hiring processes into a centralized, intelligent, and efficient recruitment ecosystem.

The platform helps organizations manage their complete recruitment lifecycle, from job creation and candidate applications to resume screening, interview scheduling, candidate evaluation, selection, and offer management.

AmbiHire combines modern web technologies, structured recruitment workflows, and AI-assisted capabilities to reduce manual work, improve hiring efficiency, and support data-driven recruitment decisions.

### 🎯 Vision

To build a smarter and more transparent recruitment ecosystem where organizations can discover, evaluate, and hire the right talent efficiently using technology and artificial intelligence.

---

## 💡 Problem Statement

Traditional recruitment processes often involve several challenges:

- Recruitment information scattered across emails, spreadsheets, and multiple platforms.
- Time-consuming manual resume screening and candidate shortlisting.
- Difficulty tracking applications throughout the hiring pipeline.
- Inefficient coordination between recruiters and hiring managers.
- Lack of structured interview feedback and candidate evaluation.
- Limited visibility into recruitment performance and hiring analytics.
- Poor communication and application-status visibility for candidates.

**AmbiHire addresses these challenges through a centralized recruitment management platform with AI-assisted recruitment capabilities.**

---

## ✨ Key Features

### 1. Authentication & Role-Based Access

- Secure user registration and login.
- Role-based access control (RBAC).
- Separate experiences for candidates, recruiters, hiring managers, and administrators.
- Secure session and token management.

### 2. Job Management

- Create, update, and manage job openings.
- Publish job opportunities.
- Maintain job descriptions and requirements.
- Manage open and closed positions.
- Organize recruitment requirements.

### 3. Candidate Management

- Candidate profile management.
- Resume and document uploads.
- Job discovery and application.
- Application history and status tracking.
- Centralized candidate information.

### 4. AI-Powered Resume Screening

- Resume parsing and information extraction.
- Skills identification.
- Candidate-to-job requirement matching.
- AI-assisted candidate evaluation.
- Explainable matching insights to support recruiters.

### 5. Recruitment Pipeline Management

- Centralized application tracking.
- Candidate shortlisting.
- Application status management.
- Hiring pipeline visibility.
- Selection and rejection management.

### 6. Interview Management

- Interview scheduling.
- Interview kits and evaluation scorecards.
- Structured feedback collection.
- Hiring manager collaboration.
- Interview status tracking.

### 7. Offer Management

- Candidate selection management.
- Offer preparation and tracking.
- Offer status management.
- Recruitment workflow visibility.

### 8. Dashboard & Analytics

- Recruitment activity overview.
- Job and application statistics.
- Candidate pipeline insights.
- Hiring performance reporting.

### 9. Super Admin Management

- Organization management.
- User and permission management.
- Workflow configuration.
- Branding and integration settings.
- Audit and administrative controls.

> Note: These features describe the AmbiHire product scope and roadmap. Individual modules may be under development or planned.

---

## 👥 User Roles

| Role           | Responsibilities                                                                                   |
| -------------- | -------------------------------------------------------------------------------------------------- |
| Candidate      | Create profiles, upload resumes, discover jobs, apply, and track applications.                     |
| Recruiter / HR | Create jobs, manage applicants, shortlist candidates, schedule interviews, and manage offers.      |
| Hiring Manager | Review shortlisted candidates, evaluate interviews, provide feedback, and record hiring decisions. |
| Super Admin    | Manage organizations, users, permissions, configurations, and platform settings.                   |

---

## 🔄 Recruitment Workflow

```text
Hiring Requirement
        |
        v
Job Creation & Approval
        |
        v
Publish Job Opening
        |
        v
Candidate Registration
        |
        v
Resume Upload & Application
        |
        v
AI-Assisted Resume Screening
        |
        v
Recruiter Review
        |
        v
Candidate Shortlisting
        |
        v
Interview Scheduling
        |
        v
Interview & Evaluation
        |
        v
Selection / Rejection
        |
        v
Offer Management
        |
        v
Onboarding / HRMS Handoff
```

---

## 🧠 AI Integration

Artificial Intelligence is intended to assist recruiters in making better and faster hiring decisions.

Potential AI capabilities include:

- Resume parsing and structured information extraction.
- Skill identification and classification.
- Job description generation assistance.
- Semantic candidate-job matching.
- Resume screening insights.
- Candidate suitability explanations.

**Human-in-the-loop approach:** AI provides recommendations and supporting evidence, while final hiring decisions remain with authorized human decision-makers.

---

## 🏗️ Technology Stack

The following represents the planned implementation direction based on the team's technical discussions. Update it to match the final approved and implemented stack.

### Frontend

- React.js
- JavaScript
- HTML5
- CSS3
- Bootstrap / Tailwind CSS (as selected)

### Backend

- Java 21
- Spring Boot 3.x
- Spring MVC
- Spring Data JPA
- Hibernate
- RESTful APIs

### Database

- PostgreSQL

### Security

- Spring Security
- JWT Authentication
- BCrypt Password Hashing
- Role-Based Access Control (RBAC)

### AI / Machine Learning

- Python
- NLP and Resume Parsing
- Embeddings and Semantic Matching
- LLM API integrations where appropriate

### File Storage

- Cloudinary / AWS S3-compatible storage

### Development & Testing Tools

- Git & GitHub
- IntelliJ IDEA
- VS Code
- Postman
- Swagger / OpenAPI
- Maven
- Docker
- JUnit & Mockito

---

## 🏛️ Backend Architecture

The planned backend follows a modular and layered architecture using Spring Boot.

```text
                CLIENT APPLICATION
                       |
                       v
                REST API LAYER
                       |
                       v
               CONTROLLER LAYER
                       |
                       v
                SERVICE LAYER
                       |
                       v
              REPOSITORY LAYER
                       |
                       v
                 DATABASE
```

### Proposed Backend Modules

```text
backend/
│
└── src/main/java/
    └── com/ambihire/
        │
        ├── config/
        ├── security/
        ├── auth/
        ├── user/
        ├── organization/
        ├── job/
        ├── candidate/
        ├── resume/
        ├── application/
        ├── interview/
        ├── notification/
        ├── offer/
        ├── dashboard/
        └── common/
```

### Proposed API Structure

| Module         | API Base Path        |
| -------------- | -------------------- |
| Authentication | `/api/auth`          |
| Jobs           | `/api/jobs`          |
| Applications   | `/api/applications`  |
| Interviews     | `/api/interviews`    |
| Candidates     | `/api/candidates`    |
| Resumes        | `/api/resumes`       |
| Offers         | `/api/offers`        |
| Notifications  | `/api/notifications` |
| Dashboard      | `/api/dashboard`     |

These are planned API namespaces, not a claim that all endpoints are already implemented.

---

## 📁 Project Structure

The intended repository structure is:

```text
AmbiHire/
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── hooks/
│   │   ├── context/
│   │   └── utils/
│   ├── package.json
│   └── README.md
│
├── backend/
│   ├── src/
│   │   ├── main/
│   │   └── test/
│   ├── pom.xml
│   └── README.md
│
├── ai-service/
│   └── README.md
│
├── docs/
│
├── .gitignore
├── README.md
└── LICENSE
```

The `ai-service/` directory is optional and should be added when a separate AI service is introduced.

---

## ⚙️ Installation & Setup

### Prerequisites

Install the following tools:

- Git
- Node.js and npm
- Java Development Kit (JDK 21)
- Apache Maven
- PostgreSQL
- IntelliJ IDEA or VS Code

### 1. Clone the Repository

```bash
git clone https://github.com/Ambider/AmbiHire.git
```

Navigate into the project:

```bash
cd AmbiHire
```

### 2. Frontend Setup

```bash
cd frontend
npm install
```

Start the development server:

```bash
npm run dev
```

### 3. Backend Setup

Open another terminal:

```bash
cd backend
```

Configure your database connection and environment variables.

Run the application using Maven:

```bash
mvn spring-boot:run
```

Alternatively, if the Maven wrapper is available:

```bash
mvnw.cmd spring-boot:run
```

### 4. Database Configuration

Create a PostgreSQL database:

```sql
CREATE DATABASE ambihire;
```

Configure the application using environment variables or your local application configuration.

Example:

```properties
spring.datasource.url=${DB_URL}
spring.datasource.username=${DB_USERNAME}
spring.datasource.password=${DB_PASSWORD}
```

Do not commit actual database credentials or API keys to GitHub.

> Setup commands and configuration examples should be adjusted to the actual frontend tooling and backend implementation.

---

## 🔐 Security Considerations

AmbiHire handles sensitive candidate and organizational information. Security is an important part of the platform.

- Secure authentication and authorization.
- Role-based access control.
- Password hashing.
- Secure resume and document storage.
- Organization and tenant data isolation.
- Input validation and error handling.
- API access restrictions.
- Audit logging.
- Candidate data privacy and retention controls.

---

## 🚀 Development Roadmap

| Phase   | Focus Area                                       |
| ------- | ------------------------------------------------ |
| Phase 1 | Authentication and role management               |
| Phase 2 | Job management and candidate applications        |
| Phase 3 | Recruiter workspace and hiring pipeline          |
| Phase 4 | Hiring manager feedback and interview scheduling |
| Phase 5 | Notifications and offer management               |
| Phase 6 | AI resume parsing and candidate matching         |
| Phase 7 | Analytics, reporting, and integrations           |
| Phase 8 | Testing, optimization, and deployment            |

---

## 🤝 Team Collaboration

We follow a structured Git-based development workflow.

### Branching Strategy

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

### Contribution Guidelines

1. Clone the repository.
2. Create a new feature branch.
3. Implement your assigned functionality.
4. Test your changes.
5. Commit your changes with meaningful messages.
6. Push your branch to GitHub.
7. Create a Pull Request.
8. Get your changes reviewed before merging.

### Git Commands

```bash
# Get latest changes
git pull origin develop

# Create feature branch
git checkout -b feature/your-feature

# Stage changes
git add .

# Commit changes
git commit -m "Add: your feature description"

# Push changes
git push -u origin feature/your-feature
```

---

## 🧪 Testing

The project should use a combination of:

- Unit Testing
- Integration Testing
- REST API Testing
- Frontend Component Testing
- End-to-End Testing
- Authentication and Authorization Testing

Backend testing can use JUnit and Mockito, while API testing can use Postman.

---

## 🌟 Future Enhancements

- Advanced AI-powered recruitment insights.
- Semantic candidate search.
- Automated interview assistance.
- Calendar and communication integrations.
- Talent Pool and Candidate CRM.
- Campus Recruitment.
- Employee Referral Management.
- Advanced recruitment analytics.
- HRMS/HCM integrations.
- Onboarding workflow integration.

---

## 🏢 About AmbiDer

AmbiDer is the parent organization behind AmbiHire and AmbiDer Expert Network (AEN).

**AmbiHire** focuses on employee recruitment and talent acquisition.

**AEN** focuses on connecting businesses with verified external experts, consultants, fractional leaders, and specialist firms for defined business engagements.

Both products address different business needs and operate as separate product workstreams.

---

## 📄 License

This project is proprietary and intended for authorized development and use within the AmbiDer organization.

Unauthorized copying, redistribution, or commercial use is not permitted without appropriate authorization.

---

\<p align="center">   \<strong>Built with ❤️ by the AmbiDer Team\</strong>   \<br/>   \<sub>AmbiHire – Smarter Hiring Starts Here.\</sub> \</p>
