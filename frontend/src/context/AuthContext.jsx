import { createContext, useContext, useMemo, useState } from 'react';
import { authService } from '../services/auth.js';
import { TOKEN_STORAGE_KEY } from '../services/api.js';

const USER_STORAGE_KEY = 'ambihire.user';
const AuthContext = createContext(null);
const roles = ['CANDIDATE', 'RECRUITER', 'SUPER_ADMIN'];

function readStoredUser() {
  const value = localStorage.getItem(USER_STORAGE_KEY);
  if (!value) return null;

  try {
    const user = JSON.parse(value);
    return user && roles.includes(user.role) ? user : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredUser);

  async function login(credentials) {
    const result = await authService.login(credentials);
    localStorage.setItem(TOKEN_STORAGE_KEY, result.token);
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(result.user));
    setUser(result.user);
    return result.user;
  }

  async function register(details) {
    const result = await authService.register(details);
    localStorage.setItem(TOKEN_STORAGE_KEY, result.token);
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(result.user));
    setUser(result.user);
    return result.user;
  }

  function logout() {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(USER_STORAGE_KEY);
    setUser(null);
  }

  const value = useMemo(
    () => ({ user, login, register, logout }),
    [user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider.');
  }
  return context;
}
