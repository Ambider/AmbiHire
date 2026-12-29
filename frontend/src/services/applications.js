import { api } from './api.js';

const MOCK_APPLICATIONS_KEY = 'ambihire.mockApplications';
const demoApplications = [
  {
    id: 'application-demo-1',
    candidateId: 'candidate-1',
    jobId: 'job-101',
    jobTitle: 'Frontend Engineer',
    companyName: 'Northstar Technologies',
    location: 'Bengaluru',
    status: 'SHORTLISTED',
    appliedAt: '2026-11-27T09:00:00Z',
  },
  {
    id: 'application-demo-2',
    candidateId: 'candidate-1',
    jobId: 'job-103',
    jobTitle: 'Java Backend Developer',
    companyName: 'Cedar Financial',
    location: 'Hyderabad',
    status: 'INTERVIEW',
    appliedAt: '2026-11-24T11:30:00Z',
  },
  {
    id: 'application-demo-3',
    candidateId: 'candidate-1',
    jobId: 'job-104',
    jobTitle: 'Talent Acquisition Associate',
    companyName: 'BrightPath Consulting',
    location: 'Mumbai',
    status: 'APPLIED',
    appliedAt: '2026-11-19T13:15:00Z',
  },
];

function readLocalApplications() {
  return JSON.parse(localStorage.getItem(MOCK_APPLICATIONS_KEY) || '[]');
}

export async function getMyApplications(candidateId, signal) {
  if (import.meta.env.VITE_API_URL) {
    const { data } = await api.get('/applications/my', { signal });
    if (!Array.isArray(data)) {
      throw new Error('The applications service returned an unexpected response.');
    }
    return data;
  }

  const demo = candidateId === 'candidate-1' ? demoApplications : [];
  return [...demo, ...readLocalApplications()].filter(
    (application) => application.candidateId === candidateId,
  );
}

export async function applyToJob(jobId, candidateId, job) {
  if (import.meta.env.VITE_API_URL) {
    const { data } = await api.post(`/applications/${jobId}`);
    return data;
  }

  const applications = readLocalApplications();
  const hasDemoApplication =
    candidateId === 'candidate-1' &&
    demoApplications.some(
      (application) =>
        application.jobId === jobId &&
        application.candidateId === candidateId,
    );
  const existingApplication = applications.find(
    (application) =>
      application.jobId === jobId &&
      application.candidateId === candidateId,
  );
  if (hasDemoApplication || existingApplication) {
    throw new Error('You have already applied to this job.');
  }

  const application = {
    id: `mock-${Date.now()}`,
    jobId,
    candidateId,
    jobTitle: job?.title,
    companyName: job?.companyName,
    location: job?.location,
    jobType: job?.jobType,
    status: 'APPLIED',
    appliedAt: new Date().toISOString(),
  };
  applications.push(application);
  localStorage.setItem(MOCK_APPLICATIONS_KEY, JSON.stringify(applications));
  return application;
}
