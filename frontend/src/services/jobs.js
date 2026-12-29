import { api } from './api.js';

const MOCK_JOBS_KEY = 'ambihire.mockJobs';

const mockJobs = [
  {
    id: 'job-101',
    recruiterId: 'recruiter-1',
    title: 'Frontend Engineer',
    companyName: 'Northstar Technologies',
    location: 'Bengaluru',
    jobType: 'FULL_TIME',
    experienceRequired: '2-4 years',
    salaryRange: '₹12-18 LPA',
    skillsRequired: 'React, JavaScript, CSS, REST APIs',
    description:
      'Build accessible, responsive product experiences with a collaborative engineering team. You will work closely with design and backend teams to deliver reliable features.',
    status: 'OPEN',
    applicantsCount: 12,
    createdAt: '2026-11-29T10:00:00Z',
  },
  {
    id: 'job-102',
    title: 'Product Design Intern',
    companyName: 'Mosaic Labs',
    location: 'Remote',
    jobType: 'INTERNSHIP',
    experienceRequired: 'Fresher',
    salaryRange: '₹25,000-35,000 / month',
    skillsRequired: 'Figma, UI Design, Prototyping, User Research',
    description:
      'Support the product design team with research, wireframes, and polished interface designs. This internship is suited to curious early-career designers.',
    status: 'OPEN',
    createdAt: '2026-11-27T09:00:00Z',
  },
  {
    id: 'job-103',
    recruiterId: 'recruiter-1',
    title: 'Java Backend Developer',
    companyName: 'Cedar Financial',
    location: 'Hyderabad',
    jobType: 'FULL_TIME',
    experienceRequired: '3-5 years',
    salaryRange: '₹15-22 LPA',
    skillsRequired: 'Java, Spring Boot, PostgreSQL, REST APIs',
    description:
      'Develop and maintain secure backend services, contribute to API design, and partner with product teams to deliver dependable financial tools.',
    status: 'OPEN',
    applicantsCount: 8,
    createdAt: '2026-11-25T12:00:00Z',
  },
  {
    id: 'job-104',
    recruiterId: 'recruiter-1',
    title: 'Talent Acquisition Associate',
    companyName: 'BrightPath Consulting',
    location: 'Mumbai',
    jobType: 'FULL_TIME',
    experienceRequired: '1-3 years',
    salaryRange: '₹6-9 LPA',
    skillsRequired: 'Recruiting, Communication, Sourcing, Interviewing',
    description:
      'Coordinate hiring from role intake through interview scheduling, and build a thoughtful candidate experience across multiple teams.',
    status: 'OPEN',
    applicantsCount: 5,
    createdAt: '2026-11-22T08:30:00Z',
  },
  {
    id: 'job-105',
    title: 'QA Engineer',
    companyName: 'Orbit Commerce',
    location: 'Pune',
    jobType: 'FULL_TIME',
    experienceRequired: '5+ years',
    salaryRange: '₹18-26 LPA',
    skillsRequired: 'Test Automation, Playwright, API Testing, CI/CD',
    description:
      'Own quality practices for customer-facing workflows, improve automated test coverage, and work with engineers to prevent regressions.',
    status: 'OPEN',
    createdAt: '2026-11-20T08:30:00Z',
  },
  {
    id: 'job-106',
    title: 'Customer Support Specialist',
    companyName: 'Harbor Health',
    location: 'Delhi NCR',
    jobType: 'PART_TIME',
    experienceRequired: '0-2 years',
    salaryRange: '₹20,000-30,000 / month',
    skillsRequired: 'Customer Support, Documentation, Communication',
    description:
      'Help customers get the most from our services, resolve product questions, and share recurring feedback with the product team.',
    status: 'OPEN',
    createdAt: '2026-11-18T08:30:00Z',
  },
  {
    id: 'job-107',
    title: 'Remote Content Editor',
    companyName: 'Common Ground Media',
    location: 'Remote',
    jobType: 'REMOTE',
    experienceRequired: '2-4 years',
    salaryRange: '₹8-12 LPA',
    skillsRequired: 'Content Writing, Editing, SEO, Research',
    description:
      'Edit clear, useful content for a growing digital publication and collaborate with writers on research, structure, and publishing quality.',
    status: 'OPEN',
    createdAt: '2026-11-16T08:30:00Z',
  },
];

const mockJobIds = new Set(mockJobs.map((job) => String(job.id)));

function getMockJobs() {
  const saved = localStorage.getItem(MOCK_JOBS_KEY);
  return saved ? JSON.parse(saved) : mockJobs;
}

function saveMockJobs(jobs) {
  localStorage.setItem(MOCK_JOBS_KEY, JSON.stringify(jobs));
}

export async function listInternships({ signal } = {}) {
  if (import.meta.env.VITE_API_URL) {
    const { data } = await api.get('/jobs', {
      params: { type: 'INTERNSHIP' },
      signal,
    });
    if (!Array.isArray(data)) {
      throw new Error('The internships service returned an unexpected response.');
    }
    return data.filter((job) => job.jobType === 'INTERNSHIP');
  }

  return getMockJobs().filter(
    (job) =>
      !mockJobIds.has(String(job.id)) &&
      job.status === 'OPEN' &&
      job.jobType === 'INTERNSHIP',
  );
}

export async function listJobs({ q, location, type, signal } = {}) {
  if (import.meta.env.VITE_API_URL) {
    const { data } = await api.get('/jobs', {
      params: { q: q || undefined, location: location || undefined, type: type || undefined },
      signal,
    });
    if (!Array.isArray(data)) {
      throw new Error('The jobs service returned an unexpected response.');
    }
    return data;
  }

  const search = (q || '').trim().toLowerCase();
  const place = (location || '').trim().toLowerCase();
  return getMockJobs().filter((job) => {
    const matchesSearch =
      !search ||
      `${job.title} ${job.companyName} ${job.skillsRequired}`
        .toLowerCase()
        .includes(search);
    const matchesLocation = !place || job.location.toLowerCase().includes(place);
    const matchesType = !type || job.jobType === type;
    return job.status === 'OPEN' && matchesSearch && matchesLocation && matchesType;
  });
}

export async function getJobById(id) {
  if (import.meta.env.VITE_API_URL) {
    const { data } = await api.get(`/jobs/${id}`);
    return data;
  }

  const job = getMockJobs().find(
    (item) => String(item.id) === id && item.status === 'OPEN',
  );
  if (!job) {
    throw new Error('Job not found.');
  }
  return job;
}

export async function getRecruiterJobs(recruiterId) {
  if (import.meta.env.VITE_API_URL) {
    const { data } = await api.get('/recruiter/jobs');
    if (!Array.isArray(data)) {
      throw new Error('The recruiter jobs service returned an unexpected response.');
    }
    return data;
  }

  return getMockJobs().filter((job) => job.recruiterId === recruiterId);
}

export async function getRecruiterJob(id, recruiterId) {
  const jobs = await getRecruiterJobs(recruiterId);
  const job = jobs.find((item) => String(item.id) === id);
  if (!job) {
    throw new Error('Job not found in your listings.');
  }
  return job;
}

export async function createJob(job, recruiterId) {
  if (import.meta.env.VITE_API_URL) {
    const { data } = await api.post('/jobs', job);
    return data;
  }

  const jobs = getMockJobs();
  const createdJob = {
    ...job,
    id: `job-${Date.now()}`,
    recruiterId,
    status: 'OPEN',
    applicantsCount: 0,
    createdAt: new Date().toISOString(),
  };
  saveMockJobs([...jobs, createdJob]);
  return createdJob;
}

export async function updateJob(id, job, recruiterId) {
  if (import.meta.env.VITE_API_URL) {
    const { data } = await api.put(`/jobs/${id}`, job);
    return data;
  }

  const jobs = getMockJobs();
  const index = jobs.findIndex(
    (item) => String(item.id) === id && item.recruiterId === recruiterId,
  );
  if (index < 0) {
    throw new Error('Job not found in your listings.');
  }

  const updatedJob = { ...jobs[index], ...job };
  jobs[index] = updatedJob;
  saveMockJobs(jobs);
  return updatedJob;
}

export async function updateJobStatus(id, status, recruiterId) {
  if (import.meta.env.VITE_API_URL) {
    await api.patch(`/jobs/${id}/status`, { status });
    return;
  }

  const jobs = getMockJobs();
  const index = jobs.findIndex(
    (item) => String(item.id) === id && item.recruiterId === recruiterId,
  );
  if (index < 0) {
    throw new Error('Job not found in your listings.');
  }

  jobs[index] = { ...jobs[index], status };
  saveMockJobs(jobs);
}

export async function getAdminJobs() {
  if (import.meta.env.VITE_API_URL) {
    const { data } = await api.get('/admin/jobs');
    if (!Array.isArray(data)) {
      throw new Error('The admin jobs service returned an unexpected response.');
    }
    return data;
  }

  return getMockJobs();
}

export async function updateAdminJobStatus(id, status) {
  if (import.meta.env.VITE_API_URL) {
    await api.patch(`/jobs/${id}/status`, { status });
    return;
  }

  const jobs = getMockJobs();
  const index = jobs.findIndex((job) => String(job.id) === id);
  if (index < 0) {
    throw new Error('Job not found.');
  }

  jobs[index] = { ...jobs[index], status };
  saveMockJobs(jobs);
}

export async function deleteAdminJob(id) {
  if (import.meta.env.VITE_API_URL) {
    await api.delete(`/admin/jobs/${id}`);
    return;
  }

  const jobs = getMockJobs();
  const remainingJobs = jobs.filter((job) => String(job.id) !== id);
  if (remainingJobs.length === jobs.length) {
    throw new Error('Job not found.');
  }
  saveMockJobs(remainingJobs);
}
