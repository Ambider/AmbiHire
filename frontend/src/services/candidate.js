import { api } from './api.js';
import { getMyApplications } from './applications.js';
import { demoInterviews } from './mockInterviews.js';

const PROFILE_STORAGE_KEY = 'ambihire.mockProfile';
const RESUME_STORAGE_KEY = 'ambihire.mockResume';
const MOCK_INTERVIEWS_KEY = 'ambihire.mockInterviews';
const RESUME_DB_NAME = 'ambihire-resumes';
const RESUME_STORE_NAME = 'files';
const MAX_RESUME_SIZE = 5 * 1024 * 1024;
const allowedResumeExtensions = ['.pdf', '.docx'];

function profileStorageKey(userId) {
  return `${PROFILE_STORAGE_KEY}.${userId}`;
}

function resumeStorageKey(userId) {
  return `${RESUME_STORAGE_KEY}.${userId}`;
}

function defaultProfile(user) {
  return {
    fullName: user.fullName || '',
    phone: '',
    location: '',
    designation: '',
    education: '',
    experienceYears: 0,
    skills: '',
    linkedinUrl: '',
    githubUrl: '',
    summary: '',
    updatedAt: null,
  };
}

function normalizeProfile(profile) {
  return {
    ...profile,
    skills: Array.isArray(profile.skills)
      ? profile.skills.join(', ')
      : profile.skills || '',
    experienceYears: Number(profile.experienceYears) || 0,
  };
}

function openResumeDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(RESUME_DB_NAME, 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(RESUME_STORE_NAME);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function storeResumeFile(userId, file) {
  const database = await openResumeDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(RESUME_STORE_NAME, 'readwrite');
    transaction.objectStore(RESUME_STORE_NAME).put(file, userId);
    transaction.oncomplete = () => {
      database.close();
      resolve();
    };
    transaction.onerror = () => {
      database.close();
      reject(transaction.error);
    };
  });
}

async function readResumeFile(userId) {
  const database = await openResumeDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(RESUME_STORE_NAME, 'readonly');
    const request = transaction.objectStore(RESUME_STORE_NAME).get(userId);
    request.onsuccess = () => {
      database.close();
      resolve(request.result || null);
    };
    request.onerror = () => {
      database.close();
      reject(request.error);
    };
  });
}

async function removeStoredResumeFile(userId) {
  const database = await openResumeDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(RESUME_STORE_NAME, 'readwrite');
    transaction.objectStore(RESUME_STORE_NAME).delete(userId);
    transaction.oncomplete = () => {
      database.close();
      resolve();
    };
    transaction.onerror = () => {
      database.close();
      reject(transaction.error);
    };
  });
}

export function validateResumeFile(file) {
  if (!file) return 'Choose a resume file to upload.';
  const extension = file.name.slice(file.name.lastIndexOf('.')).toLowerCase();
  if (!allowedResumeExtensions.includes(extension)) {
    return 'Resume must be a PDF or DOCX file.';
  }
  if (file.size > MAX_RESUME_SIZE) {
    return 'Resume must be 5 MB or smaller.';
  }
  return '';
}

export async function getCandidateProfile(user) {
  if (import.meta.env.VITE_API_URL) {
    const { data } = await api.get('/candidate/profile');
    if (!data || typeof data !== 'object') {
      throw new Error('The profile service returned an unexpected response.');
    }
    return normalizeProfile(data);
  }

  const profile = localStorage.getItem(profileStorageKey(user.id));
  return profile
    ? normalizeProfile(JSON.parse(profile))
    : defaultProfile(user);
}

export async function saveCandidateProfile(userId, profile) {
  const payload = {
    ...profile,
    experienceYears: Number(profile.experienceYears) || 0,
    updatedAt: new Date().toISOString(),
  };

  if (import.meta.env.VITE_API_URL) {
    await api.put('/candidate/profile', payload);
    return;
  }

  localStorage.setItem(profileStorageKey(userId), JSON.stringify(payload));
}

export async function getMyInterviews(candidateId, signal) {
  if (import.meta.env.VITE_API_URL) {
    const { data } = await api.get('/interviews/my', { signal });
    if (!Array.isArray(data)) {
      throw new Error('The interviews service returned an unexpected response.');
    }
    return data;
  }

  const saved = JSON.parse(localStorage.getItem(MOCK_INTERVIEWS_KEY) || '[]');
  return [...demoInterviews, ...saved].filter(
    (interview) => interview.candidateId === candidateId,
  );
}

export async function getCandidateDashboard(candidateId, signal) {
  const [applications, interviews] = await Promise.all([
    getMyApplications(candidateId, signal),
    getMyInterviews(candidateId, signal),
  ]);
  const interviewCount =
    interviews.length ||
    applications.filter((application) => application.status === 'INTERVIEW').length;

  return {
    stats: {
      applications: applications.length,
      shortlisted: applications.filter(
        (application) => application.status === 'SHORTLISTED',
      ).length,
      interviews: interviewCount,
      hired: applications.filter((application) => application.status === 'HIRED')
        .length,
    },
    recentApplications: [...applications]
      .sort(
        (a, b) =>
          new Date(b.appliedAt || b.createdAt).getTime() -
          new Date(a.appliedAt || a.createdAt).getTime(),
      )
      .slice(0, 5),
  };
}

export async function getCandidateResume(userId) {
  if (import.meta.env.VITE_API_URL) {
    const { data } = await api.get('/candidate/profile');
    if (!data?.resumeUrl) return null;

    const url = data.resumeUrl.split('?')[0];
    return {
      resumeUrl: data.resumeUrl,
      fileName: data.resumeFileName || decodeURIComponent(url.split('/').pop()),
      uploadedAt: data.resumeUploadedAt || data.updatedAt || null,
      fileSize: data.resumeFileSize || data.fileSize || null,
    };
  }

  const stored = localStorage.getItem(resumeStorageKey(userId));
  return stored ? JSON.parse(stored) : null;
}

export async function uploadCandidateResume(userId, file) {
  const validationError = validateResumeFile(file);
  if (validationError) throw new Error(validationError);

  if (import.meta.env.VITE_API_URL) {
    const formData = new FormData();
    formData.append('file', file);
    const { data } = await api.post('/candidate/resume', formData);
    return {
      ...data,
      fileName: data?.fileName || file.name,
      uploadedAt: data?.uploadedAt || new Date().toISOString(),
      fileSize: data?.fileSize || file.size,
    };
  }

  const uploadedAt = new Date().toISOString();
  await storeResumeFile(userId, file);
  const resume = { fileName: file.name, fileSize: file.size, uploadedAt };
  localStorage.setItem(resumeStorageKey(userId), JSON.stringify(resume));
  return resume;
}

export async function downloadCandidateResume(userId, resume) {
  if (import.meta.env.VITE_API_URL) {
    if (!resume.resumeUrl) {
      throw new Error('The resume download URL is unavailable.');
    }
    const { data } = await api.get(resume.resumeUrl, {
      responseType: 'blob',
    });
    return data;
  }

  const file = await readResumeFile(userId);
  if (!file) {
    throw new Error('The stored resume file is unavailable. Upload it again.');
  }
  return file;
}

export async function removeCandidateResume(userId) {
  if (import.meta.env.VITE_API_URL) {
    await api.delete('/candidate/resume');
    return;
  }

  await removeStoredResumeFile(userId);
  localStorage.removeItem(resumeStorageKey(userId));
}
