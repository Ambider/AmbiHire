import { api } from './api.js';
import { getRecruiterJobs } from './jobs.js';
import { demoInterviews } from './mockInterviews.js';

const MOCK_APPLICANTS_KEY = 'ambihire.mockRecruiterApplicants';
const MOCK_INTERVIEWS_KEY = 'ambihire.mockInterviews';
const demoApplicants = [
  {
    id: 'application-demo-1',
    applicationId: 'application-demo-1',
    jobId: 'job-101',
    candidateName: 'Aarav Mehta',
    email: 'aarav.mehta@example.com',
    skills: ['React', 'TypeScript', 'CSS'],
    jobTitle: 'Frontend Engineer',
    appliedAt: '2026-11-27T09:00:00Z',
    resumeUrl: `data:text/plain;charset=utf-8,${encodeURIComponent('Resume for Aarav Mehta\nSkills: React, TypeScript, CSS')}`,
    status: 'SHORTLISTED',
  },
  {
    id: 'application-demo-2',
    applicationId: 'application-demo-2',
    jobId: 'job-103',
    candidateId: 'candidate-1',
    candidateName: 'Demo Candidate',
    email: 'candidate@ambihire.local',
    skills: ['Java', 'Spring Boot', 'PostgreSQL'],
    jobTitle: 'Java Backend Developer',
    appliedAt: '2026-11-24T11:30:00Z',
    resumeUrl: `data:text/plain;charset=utf-8,${encodeURIComponent('Resume for Demo Candidate\nSkills: Java, Spring Boot, PostgreSQL')}`,
    status: 'INTERVIEW',
  },
  {
    id: 'application-demo-3',
    applicationId: 'application-demo-3',
    jobId: 'job-104',
    candidateName: 'Kabir Shah',
    email: 'kabir.shah@example.com',
    skills: ['Recruiting', 'Sourcing', 'Communication'],
    jobTitle: 'Talent Acquisition Associate',
    appliedAt: '2026-11-19T13:15:00Z',
    resumeUrl: `data:text/plain;charset=utf-8,${encodeURIComponent('Resume for Kabir Shah\nSkills: Recruiting, Sourcing, Communication')}`,
    status: 'APPLIED',
  },
];

function getMockApplicants() {
  const saved = JSON.parse(localStorage.getItem(MOCK_APPLICANTS_KEY) || '[]');
  const savedById = new Map(saved.map((applicant) => [applicant.id, applicant]));
  const demoIds = new Set(demoApplicants.map((applicant) => applicant.id));
  return [
    ...demoApplicants.map((applicant) => ({
      ...applicant,
      ...savedById.get(applicant.id),
    })),
    ...saved.filter((applicant) => !demoIds.has(applicant.id)),
  ];
}

function getMockInterviews() {
  const saved = JSON.parse(localStorage.getItem(MOCK_INTERVIEWS_KEY) || '[]');
  return [...demoInterviews, ...saved];
}

export async function getRecruiterDashboard(recruiterId) {
  if (import.meta.env.VITE_API_URL) {
    const { data } = await api.get('/recruiter/dashboard');
    if (!data || typeof data !== 'object') {
      throw new Error('The recruiter dashboard service returned an unexpected response.');
    }
    return data;
  }

  const jobs = await getRecruiterJobs(recruiterId);
  const jobIds = new Set(jobs.map((job) => String(job.id)));
  const recentApplicants = getMockApplicants().filter((applicant) =>
    jobIds.has(applicant.jobId),
  );

  return {
    activeJobs: jobs.filter((job) => job.status === 'OPEN').length,
    totalApplicants: jobs.reduce(
      (count, job) => count + (Number(job.applicantsCount) || 0),
      0,
    ),
    shortlisted: recentApplicants.filter(
      (applicant) => applicant.status === 'SHORTLISTED',
    ).length,
    upcomingInterviews: recruiterId === 'recruiter-1' ? 2 : 0,
    recentApplicants,
  };
}

export async function getJobApplicants(jobId) {
  if (import.meta.env.VITE_API_URL) {
    const { data } = await api.get(`/recruiter/jobs/${jobId}/applicants`);
    if (!Array.isArray(data)) {
      throw new Error('The applicants service returned an unexpected response.');
    }
    return data;
  }

  return getMockApplicants().filter(
    (applicant) => String(applicant.jobId) === jobId,
  );
}

export async function updateApplicantStatus(applicationId, status) {
  if (import.meta.env.VITE_API_URL) {
    await api.patch(`/applications/${applicationId}/status`, { status });
    return;
  }

  const applicants = getMockApplicants();
  const applicant = applicants.find(
    (item) => String(item.applicationId || item.id) === applicationId,
  );
  if (!applicant) {
    throw new Error('Applicant application was not found.');
  }
  applicant.status = status;
  localStorage.setItem(MOCK_APPLICANTS_KEY, JSON.stringify(applicants));
}

export async function scheduleInterview(applicant, details, recruiterId) {
  const payload = {
    applicationId: applicant.applicationId || applicant.id,
    scheduledAt: new Date(details.scheduledAt).toISOString(),
    meetingLink: details.meetingLink,
    notes: details.notes,
  };

  if (import.meta.env.VITE_API_URL) {
    const { data } = await api.post('/interviews', payload);
    return data;
  }

  const interview = {
    id: `interview-${Date.now()}`,
    recruiterId,
    candidateId: applicant.candidateId || applicant.candidate?.id,
    candidateName:
      applicant.candidateName || applicant.candidate?.fullName || 'Candidate',
    jobId: applicant.jobId,
    jobTitle: applicant.jobTitle,
    companyName: applicant.companyName,
    ...payload,
    status: 'SCHEDULED',
  };
  localStorage.setItem(
    MOCK_INTERVIEWS_KEY,
    JSON.stringify([...JSON.parse(localStorage.getItem(MOCK_INTERVIEWS_KEY) || '[]'), interview]),
  );
  return interview;
}

export async function getRecruiterInterviews(recruiterId) {
  if (import.meta.env.VITE_API_URL) {
    const { data } = await api.get('/recruiter/interviews');
    if (!Array.isArray(data)) {
      throw new Error('The recruiter interviews service returned an unexpected response.');
    }
    return data;
  }

  return getMockInterviews().filter(
    (interview) => interview.recruiterId === recruiterId,
  );
}
