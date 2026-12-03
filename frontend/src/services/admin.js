import { api } from './api.js';
import { authService } from './auth.js';
import {
  getAdminJobs as fetchAdminJobs,
  updateAdminJobStatus,
  deleteAdminJob,
} from './jobs.js';

export async function getAdminDashboard() {
  if (import.meta.env.VITE_API_URL) {
    const { data } = await api.get('/admin/stats');
    if (!data || typeof data !== 'object') {
      throw new Error('The admin dashboard service returned an unexpected response.');
    }
    return data;
  }

  const users = authService.getMockUsers();
  const jobs = await fetchAdminJobs();
  const recentSignups = users
    .filter((user) => user.role !== 'SUPER_ADMIN')
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    )
    .slice(0, 5);

  return {
    totalCandidates: users.filter((user) => user.role === 'CANDIDATE').length,
    totalRecruiters: users.filter((user) => user.role === 'RECRUITER').length,
    activeJobs: jobs.filter((job) => job.status === 'OPEN').length,
    totalApplications: jobs.reduce(
      (count, job) => count + (Number(job.applicantsCount) || 0),
      0,
    ),
    recentSignups,
  };
}

export async function getAdminUsers(role = 'ALL') {
  if (import.meta.env.VITE_API_URL) {
    const { data } = await api.get('/admin/users', {
      params: role === 'ALL' ? undefined : { role },
    });
    if (!Array.isArray(data)) {
      throw new Error('The admin users service returned an unexpected response.');
    }
    return data;
  }

  return authService
    .getMockUsers()
    .filter((user) => user.role !== 'SUPER_ADMIN')
    .filter((user) => role === 'ALL' || user.role === role);
}

export async function setAdminUserActive(userId, isActive) {
  if (import.meta.env.VITE_API_URL) {
    await api.patch(`/admin/users/${userId}/status`, { isActive });
    return;
  }

  authService.setMockUserStatus(userId, isActive);
}

export async function getAdminJobs() {
  const jobs = await fetchAdminJobs();
  const recruiters = new Map(
    authService
      .getMockUsers()
      .filter((user) => user.role === 'RECRUITER')
      .map((user) => [user.id, user.fullName]),
  );

  return jobs.map((job) => ({
    ...job,
    recruiterName:
      job.recruiterName ||
      job.recruiter?.fullName ||
      recruiters.get(job.recruiterId) ||
      'Hiring Team',
  }));
}

export { updateAdminJobStatus, deleteAdminJob };
