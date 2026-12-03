import { api } from './api.js';

const MOCK_USER_STATUSES_KEY = 'ambihire.mockUserStatuses';

const mockUsers = [
  {
    id: 'candidate-1',
    fullName: 'Demo Candidate',
    email: 'candidate@ambihire.local',
    password: 'password',
    role: 'CANDIDATE',
    isActive: true,
    createdAt: '2026-11-20T10:00:00Z',
  },
  {
    id: 'recruiter-1',
    fullName: 'Demo Recruiter',
    email: 'recruiter@ambihire.local',
    password: 'password',
    role: 'RECRUITER',
    isActive: true,
    createdAt: '2026-11-22T10:00:00Z',
  },
  {
    id: 'admin-1',
    fullName: 'Demo Admin',
    email: 'admin@ambihire.local',
    password: 'password',
    role: 'SUPER_ADMIN',
    isActive: true,
    createdAt: '2026-11-25T10:00:00Z',
  },
];

const registeredUsers = [];

function getMockUserRecords() {
  return [...mockUsers, ...registeredUsers];
}

function getMockUserStatuses() {
  return JSON.parse(localStorage.getItem(MOCK_USER_STATUSES_KEY) || '{}');
}

function isMockUserActive(user) {
  const statuses = getMockUserStatuses();
  return statuses[user.id] ?? user.isActive ?? true;
}

function toResponse(user) {
  const { password, ...publicUser } = user;
  return {
    token: `mock-token-${user.id}`,
    user: publicUser,
  };
}

async function login(credentials) {
  if (import.meta.env.VITE_API_URL) {
    const { data } = await api.post('/auth/login', credentials);
    return data;
  }

  const user = [...mockUsers, ...registeredUsers].find(
    (item) =>
      item.email.toLowerCase() === credentials.email.toLowerCase() &&
      item.password === credentials.password,
  );
  if (!user) {
    throw new Error('Invalid email or password.');
  }
  if (!isMockUserActive(user)) {
    throw new Error('This account is inactive.');
  }
  return toResponse({ ...user, isActive: true });
}

async function register(details) {
  if (import.meta.env.VITE_API_URL) {
    const { data } = await api.post('/auth/register', details);
    return data;
  }

  if (!['CANDIDATE', 'RECRUITER'].includes(details.role)) {
    throw new Error('Choose a valid account role.');
  }
  if (getMockUserRecords().some(
    (user) => user.email.toLowerCase() === details.email.toLowerCase(),
  )) {
    throw new Error('An account with this email already exists.');
  }

  const user = {
    id: `mock-${Date.now()}`,
    fullName: details.fullName,
    email: details.email,
    password: details.password,
    role: details.role,
    isActive: true,
    createdAt: new Date().toISOString(),
  };
  registeredUsers.push(user);
  return toResponse(user);
}

function getMockUsers() {
  return getMockUserRecords().map(({ password, ...user }) => ({
    ...user,
    isActive: isMockUserActive(user),
  }));
}

function setMockUserStatus(userId, isActive) {
  const user = getMockUserRecords().find((item) => item.id === userId);
  if (!user) {
    throw new Error('User not found.');
  }

  const statuses = getMockUserStatuses();
  statuses[userId] = Boolean(isActive);
  localStorage.setItem(MOCK_USER_STATUSES_KEY, JSON.stringify(statuses));
  user.isActive = Boolean(isActive);
}

export const authService = {
  login,
  register,
  getMockUsers,
  setMockUserStatus,
};
