import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from './AuthContext.jsx';

const STORAGE_PREFIX = 'ambihire.notifications.';
const NotificationContext = createContext(null);

function storageKey(userId) {
  return `${STORAGE_PREFIX}${userId}`;
}

function sampleNotifications(role) {
  const now = Date.now();
  const recruiter = role === 'RECRUITER';
  return [
    {
      id: `sample-application-${role}`,
      title: recruiter ? 'New applicant received' : 'Application shortlisted',
      message: recruiter
        ? 'A candidate applied for Frontend Engineer.'
        : 'Your Frontend Engineer application was shortlisted.',
      type: 'APPLICATION',
      isRead: false,
      createdAt: new Date(now - 1000 * 60 * 18).toISOString(),
      link: recruiter ? '/recruiter/jobs/job-101/applicants' : '/candidate/applications',
    },
    {
      id: `sample-interview-${role}`,
      title: recruiter ? 'Upcoming interview' : 'Interview scheduled',
      message: recruiter
        ? 'You have an interview coming up for Java Backend Developer.'
        : 'An interview has been scheduled for Java Backend Developer.',
      type: 'INTERVIEW',
      isRead: false,
      createdAt: new Date(now - 1000 * 60 * 60 * 3).toISOString(),
      link: recruiter ? '/recruiter/interviews' : '/candidate/interviews',
    },
    {
      id: `sample-system-${role}`,
      title: 'Welcome to AmbiHire',
      message: 'Keep your profile up to date to make the most of your workspace.',
      type: 'SYSTEM',
      isRead: true,
      createdAt: new Date(now - 1000 * 60 * 60 * 24).toISOString(),
    },
  ];
}

function readNotifications(user) {
  if (!user?.id) return [];
  const saved = localStorage.getItem(storageKey(user.id));
  if (!saved) return sampleNotifications(user.role);

  try {
    const notifications = JSON.parse(saved);
    return Array.isArray(notifications) ? notifications : sampleNotifications(user.role);
  } catch {
    return sampleNotifications(user.role);
  }
}

export function NotificationProvider({ children }) {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [loadedFor, setLoadedFor] = useState(null);

  useEffect(() => {
    if (!user?.id) {
      setNotifications([]);
      setLoadedFor(null);
      return;
    }

    setNotifications(readNotifications(user));
    setLoadedFor(user.id);
  }, [user?.id, user?.role]);

  useEffect(() => {
    if (user?.id && loadedFor === user.id) {
      localStorage.setItem(storageKey(user.id), JSON.stringify(notifications));
    }
  }, [loadedFor, notifications, user?.id]);

  useEffect(() => {
    if (!user?.id) return undefined;
    function syncNotifications(event) {
      if (event.key === storageKey(user.id)) {
        setNotifications(readNotifications(user));
      }
    }
    window.addEventListener('storage', syncNotifications);
    return () => window.removeEventListener('storage', syncNotifications);
  }, [user?.id, user?.role]);

  function addNotification(
    notification,
    recipientId = user?.id,
    recipientRole = 'CANDIDATE',
  ) {
    if (!recipientId) return;
    const next = {
      ...notification,
      id: notification.id || `notification-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      isRead: false,
      createdAt: notification.createdAt || new Date().toISOString(),
    };

    if (recipientId === user?.id) {
      setNotifications((current) => [next, ...current].slice(0, 50));
      return;
    }

    const recipientNotifications = readNotifications({
      id: recipientId,
      role: recipientRole,
    });
    localStorage.setItem(
      storageKey(recipientId),
      JSON.stringify([next, ...recipientNotifications].slice(0, 50)),
    );
  }

  function markAsRead(id) {
    setNotifications((current) =>
      current.map((notification) =>
        notification.id === id ? { ...notification, isRead: true } : notification,
      ),
    );
  }

  function markAllAsRead() {
    setNotifications((current) =>
      current.map((notification) => ({ ...notification, isRead: true })),
    );
  }

  const value = useMemo(
    () => ({
      notifications,
      addNotification,
      markAsRead,
      markAllAsRead,
    }),
    [notifications, user?.id],
  );

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within a NotificationProvider.');
  }
  return context;
}
