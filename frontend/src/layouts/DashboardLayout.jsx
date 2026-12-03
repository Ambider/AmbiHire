import { useEffect, useRef, useState } from 'react';
import {
  Bell,
  BriefcaseBusiness,
  CalendarDays,
  ChevronDown,
  ClipboardList,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  UserRound,
  Users,
} from 'lucide-react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useNotifications } from '../context/NotificationContext.jsx';

const navigation = {
  CANDIDATE: [
    { label: 'Dashboard', to: '/candidate/dashboard', icon: LayoutDashboard },
    { label: 'Browse Jobs', to: '/candidate/jobs', icon: BriefcaseBusiness },
    { label: 'My Profile', to: '/candidate/profile', icon: UserRound },
    { label: 'Resume', to: '/candidate/resume', icon: FileText },
    { label: 'My Applications', to: '/candidate/applications', icon: ClipboardList },
    { label: 'My Interviews', to: '/candidate/interviews', icon: CalendarDays },
    { label: 'Notifications', to: '/candidate/notifications', icon: Bell },
  ],
  RECRUITER: [
    { label: 'Dashboard', to: '/recruiter/dashboard', icon: LayoutDashboard },
    { label: 'Manage Jobs', to: '/recruiter/jobs', icon: BriefcaseBusiness },
    { label: 'Post a Job', to: '/recruiter/jobs/new', icon: Plus },
    { label: 'Interviews', to: '/recruiter/interviews', icon: CalendarDays },
    { label: 'Notifications', to: '/recruiter/notifications', icon: Bell },
  ],
  SUPER_ADMIN: [
    { label: 'Dashboard', to: '/admin/dashboard', icon: LayoutDashboard },
    { label: 'Users', to: '/admin/users', icon: Users },
    { label: 'All Jobs', to: '/admin/jobs', icon: BriefcaseBusiness },
  ],
};

function getInitials(name = '') {
  return (
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join('') || '?'
  );
}

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const { notifications, markAsRead, markAllAsRead } = useNotifications();
  const { pathname } = useLocation();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [notificationMenuOpen, setNotificationMenuOpen] = useState(false);
  const userMenuRef = useRef(null);
  const notificationMenuRef = useRef(null);
  const links = navigation[user.role] || [];
  const currentPage =
    links.find((link) => link.to === pathname) ||
    [...links].reverse().find((link) => pathname.startsWith(`${link.to}/`));
  const roleLabel = user.role === 'SUPER_ADMIN' ? 'ADMIN' : user.role;
  const unreadCount = notifications.filter((notification) => !notification.isRead).length;
  const recentNotifications = [...notifications]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 5);
  const notificationsPath =
    user.role === 'RECRUITER' ? '/recruiter/notifications' : '/candidate/notifications';
  const canViewNotifications = ['CANDIDATE', 'RECRUITER'].includes(user.role);

  useEffect(() => {
    if (!userMenuOpen && !notificationMenuOpen) return undefined;
    function closeMenu(event) {
      if (!userMenuRef.current?.contains(event.target)) {
        setUserMenuOpen(false);
      }
      if (!notificationMenuRef.current?.contains(event.target)) {
        setNotificationMenuOpen(false);
      }
    }

    document.addEventListener('pointerdown', closeMenu);
    return () => document.removeEventListener('pointerdown', closeMenu);
  }, [userMenuOpen, notificationMenuOpen]);

  return (
    <div className="min-h-screen bg-canvas md:flex">
      <aside
        className={`flex flex-col border-b border-[#E2E8F0] bg-white transition-all duration-200 md:sticky md:top-0 md:h-screen md:flex-none md:border-b-0 md:border-r ${
          sidebarCollapsed
            ? 'w-full p-2 md:w-[72px]'
            : 'w-full p-4 md:w-[250px]'
        }`}
        id="dashboard-sidebar"
      >
        <div
          className={`flex ${
            sidebarCollapsed
              ? 'flex-col-reverse items-center gap-2'
              : 'items-center justify-between'
          }`}
        >
          <NavLink
            className="flex items-center gap-3"
            title={sidebarCollapsed ? 'AmbiHire' : undefined}
            to="/"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary text-white">
              <BriefcaseBusiness aria-hidden="true" size={18} />
            </span>
            {!sidebarCollapsed && (
              <span className="min-w-0">
                <span className="block text-lg font-semibold leading-tight text-primary">
                  AmbiHire
                </span>
                <span className="mt-1 inline-block rounded-full bg-primary-tint px-2 py-0.5 text-[10px] font-semibold tracking-wide text-primary">
                  {roleLabel}
                </span>
              </span>
            )}
          </NavLink>
          <button
            aria-controls="dashboard-sidebar"
            aria-expanded={!sidebarCollapsed}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-canvas hover:text-primary"
            onClick={() => setSidebarCollapsed((collapsed) => !collapsed)}
            type="button"
          >
            <Menu aria-hidden="true" size={20} />
          </button>
        </div>

        <nav
          className={`mt-6 flex gap-1 overflow-x-auto md:flex-col md:overflow-visible ${
            sidebarCollapsed ? 'items-center justify-center' : ''
          }`}
        >
          {links.map(({ label, to, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              title={sidebarCollapsed ? label : undefined}
              className={({ isActive }) =>
                `flex shrink-0 items-center border-l-[3px] py-2.5 text-sm font-medium transition-colors ${
                  sidebarCollapsed ? 'justify-center px-2' : 'gap-3 px-3'
                } ${
                  isActive
                    ? 'border-primary bg-[#EBF3F9] text-primary'
                    : 'border-transparent text-muted hover:text-primary'
                }`
              }
            >
              <Icon aria-hidden="true" size={18} />
              <span className={sidebarCollapsed ? 'sr-only' : ''}>
                {label}
              </span>
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-10 flex h-16 items-center justify-between border-b border-[#E2E8F0] bg-white px-4 md:px-8">
          <h1 className="truncate text-lg font-semibold text-ink">
            {currentPage?.label || 'Dashboard'}
          </h1>

          <div className="flex items-center gap-2">
            {canViewNotifications && (
              <div className="relative" ref={notificationMenuRef}>
                <button
                  aria-expanded={notificationMenuOpen}
                  aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ''}`}
                  className="relative flex h-10 w-10 items-center justify-center rounded-full text-muted hover:bg-canvas hover:text-primary"
                  onClick={() => {
                    setNotificationMenuOpen((open) => !open);
                    setUserMenuOpen(false);
                  }}
                  type="button"
                >
                  <Bell aria-hidden="true" size={20} />
                  {unreadCount > 0 && (
                    <span className="absolute right-0 top-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold leading-none text-white">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>
                {notificationMenuOpen && (
                  <div className="absolute right-0 top-full z-20 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-lg border border-[#E2E8F0] bg-white p-2 shadow-md">
                    <div className="flex items-center justify-between px-3 py-2">
                      <h2 className="text-sm font-semibold text-ink">
                        Notifications
                      </h2>
                      <button
                        className="text-xs font-medium text-primary hover:text-primary-hover"
                        disabled={!unreadCount}
                        onClick={markAllAsRead}
                        type="button"
                      >
                        Mark all as read
                      </button>
                    </div>
                    <div className="max-h-80 overflow-y-auto">
                      {recentNotifications.length ? (
                        recentNotifications.map((notification) => (
                          <Link
                            className={`block rounded-md px-3 py-2.5 hover:bg-[#EBF3F9] ${
                              notification.isRead ? '' : 'bg-[#EBF3F9]/60'
                            }`}
                            key={notification.id}
                            onClick={() => {
                              markAsRead(notification.id);
                              setNotificationMenuOpen(false);
                            }}
                            to={notification.link || notificationsPath}
                          >
                            <p className="text-sm font-medium text-ink">
                              {notification.title}
                            </p>
                            <p className="mt-1 line-clamp-2 text-xs text-muted">
                              {notification.message}
                            </p>
                          </Link>
                        ))
                      ) : (
                        <p className="px-3 py-5 text-center text-sm text-muted">
                          No notifications yet
                        </p>
                      )}
                    </div>
                    <Link
                      className="mt-1 flex items-center justify-center border-t border-[#E2E8F0] px-3 pt-3 text-sm font-medium text-primary hover:text-primary-hover"
                      onClick={() => setNotificationMenuOpen(false)}
                      to={notificationsPath}
                    >
                      View all
                    </Link>
                  </div>
                )}
              </div>
            )}
            <div className="relative" ref={userMenuRef}>
              <button
                aria-expanded={userMenuOpen}
                aria-haspopup="menu"
                className="flex items-center gap-2 rounded-full border border-[#E2E8F0] py-1 pl-1 pr-2 hover:bg-canvas sm:pr-3"
                onClick={() => setUserMenuOpen((open) => !open)}
                type="button"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-xs font-semibold text-white">
                  {getInitials(user.fullName)}
                </span>
                <span className="max-w-32 truncate text-sm font-medium text-ink">
                  {user.fullName}
                </span>
                <ChevronDown aria-hidden="true" className="text-muted" size={16} />
              </button>
              {userMenuOpen && (
                <div
                  className="absolute right-0 top-full z-20 mt-2 w-60 rounded-lg border border-[#E2E8F0] bg-white p-2 shadow-md"
                  role="menu"
                >
                  <div className="px-3 py-2">
                    <p className="truncate text-sm font-medium text-ink">
                      {user.fullName}
                    </p>
                    <p className="truncate text-xs text-muted">{user.email}</p>
                  </div>
                  <div className="my-1 border-t border-[#E2E8F0]" />
                  <button
                    className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm text-muted hover:bg-canvas hover:text-primary"
                    onClick={() => {
                      setUserMenuOpen(false);
                      logout();
                    }}
                    role="menuitem"
                    type="button"
                  >
                    <LogOut aria-hidden="true" size={16} />
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>
        <main className="min-w-0 p-4 md:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
