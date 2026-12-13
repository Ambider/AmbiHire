import { useEffect, useRef, useState } from 'react';
import {
  Bell,
  BriefcaseBusiness,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  ShieldCheck,
  UserRound,
  Users,
  X,
} from 'lucide-react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import Logo from '../components/common/Logo.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useNotifications } from '../context/NotificationContext.jsx';

const navigation = {
  CANDIDATE: [
    { label: 'Dashboard', to: '/candidate/dashboard', icon: LayoutDashboard, group: 'Workspace' },
    { label: 'Browse Jobs', to: '/candidate/jobs', icon: BriefcaseBusiness, group: 'Workspace' },
    { label: 'My Applications', to: '/candidate/applications', icon: ClipboardList, group: 'Workspace' },
    { label: 'My Interviews', to: '/candidate/interviews', icon: CalendarDays, group: 'Workspace' },
    { label: 'My Profile', to: '/candidate/profile', icon: UserRound, group: 'Account' },
    { label: 'Resume', to: '/candidate/resume', icon: FileText, group: 'Account' },
    { label: 'Notifications', to: '/candidate/notifications', icon: Bell, group: 'Account' },
  ],
  RECRUITER: [
    { label: 'Dashboard', to: '/recruiter/dashboard', icon: LayoutDashboard, group: 'Hiring' },
    { label: 'Manage Jobs', to: '/recruiter/jobs', icon: BriefcaseBusiness, group: 'Hiring' },
    { label: 'Post a Job', to: '/recruiter/jobs/new', icon: Plus, group: 'Hiring' },
    { label: 'Interviews', to: '/recruiter/interviews', icon: CalendarDays, group: 'Hiring' },
    { label: 'Notifications', to: '/recruiter/notifications', icon: Bell, group: 'Account' },
  ],
  SUPER_ADMIN: [
    { label: 'Dashboard', to: '/admin/dashboard', icon: LayoutDashboard, group: 'Platform' },
    { label: 'Users', to: '/admin/users', icon: Users, group: 'Platform' },
    { label: 'All Jobs', to: '/admin/jobs', icon: BriefcaseBusiness, group: 'Platform' },
  ],
};

const roleMeta = {
  CANDIDATE: { label: 'Candidate', portal: 'Candidate Portal', scope: 'Job seeker workspace', icon: UserRound },
  RECRUITER: { label: 'Recruiter', portal: 'Recruiter Portal', scope: 'Hiring team workspace', icon: BriefcaseBusiness },
  SUPER_ADMIN: { label: 'Administrator', portal: 'Admin Console', scope: 'Platform administration', icon: ShieldCheck },
};

function NavItemLink({ to, label, icon: Icon, collapsed }) {
  return (
    <NavLink
      className={({ isActive }) =>
        `group flex items-center rounded-lg text-[13.5px] font-medium transition-colors ${
          collapsed ? 'h-10 w-10 justify-center' : 'gap-3 px-3 py-2.5'
        } ${
          isActive
            ? 'bg-brand-tint font-semibold text-brand'
            : 'text-muted hover:bg-surface-secondary hover:text-ink'
        }`
      }
      title={collapsed ? label : undefined}
      to={to}
    >
      <Icon aria-hidden="true" className="shrink-0" size={18} strokeWidth={1.9} />
      <span className={collapsed ? 'sr-only' : 'truncate'}>{label}</span>
    </NavLink>
  );
}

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
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [notificationMenuOpen, setNotificationMenuOpen] = useState(false);
  const userMenuRef = useRef(null);
  const notificationMenuRef = useRef(null);
  const links = navigation[user.role] || [];
  const currentPage =
    links.find((link) => link.to === pathname) ||
    [...links].reverse().find((link) => pathname.startsWith(`${link.to}/`));
  const role = roleMeta[user.role] || { label: user.role, portal: 'Workspace' };
  const unreadCount = notifications.filter((notification) => !notification.isRead).length;
  const recentNotifications = [...notifications]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 5);
  const notificationsPath =
    user.role === 'RECRUITER' ? '/recruiter/notifications' : '/candidate/notifications';
  const canViewNotifications = ['CANDIDATE', 'RECRUITER'].includes(user.role);

  const RoleIcon = role.icon;
  const groups = [];
  links.forEach((link) => {
    const existing = groups.find((group) => group.name === link.group);
    if (existing) existing.items.push(link);
    else groups.push({ name: link.group, items: [link] });
  });

  useEffect(() => {
    setMobileOpen(false);
    setUserMenuOpen(false);
    setNotificationMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [mobileOpen]);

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
    <div className="min-h-screen bg-canvas">
      {mobileOpen && (
        <button
          aria-label="Close navigation"
          className="fixed inset-0 z-40 bg-ink/40 backdrop-blur-[1px] lg:hidden"
          onClick={() => setMobileOpen(false)}
          type="button"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[252px] flex-col border-r border-border bg-surface transition-transform duration-200 ease-out lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        } ${sidebarCollapsed ? 'lg:w-[76px]' : 'lg:w-[252px]'}`}
        id="dashboard-sidebar"
      >
        <div
          className={`flex h-16 shrink-0 items-center border-b border-border ${
            sidebarCollapsed ? 'lg:justify-center lg:px-2' : 'justify-between px-5'
          }`}
        >
          <Logo
            className={sidebarCollapsed ? 'lg:justify-center' : ''}
            compact={sidebarCollapsed}
            subtitle={role.portal}
          />
          <button
            aria-label="Close navigation"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-muted hover:bg-surface-secondary hover:text-ink lg:hidden"
            onClick={() => setMobileOpen(false)}
            type="button"
          >
            <X aria-hidden="true" size={18} />
          </button>
        </div>

        <div
          className={`flex-1 overflow-y-auto ${
            sidebarCollapsed ? 'lg:px-2' : 'px-4'
          } py-5`}
        >
          <div
            className={`mb-5 flex items-center gap-2.5 rounded-lg border border-border bg-surface-secondary/70 p-2.5 ${
              sidebarCollapsed ? 'lg:hidden' : ''
            }`}
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-brand shadow-card">
              <RoleIcon aria-hidden="true" size={16} />
            </span>
            <div className="min-w-0">
              <p className="truncate text-[12px] font-semibold text-ink">{role.label}</p>
              <p className="truncate text-[10.5px] uppercase tracking-[0.08em] text-faint">{role.scope}</p>
            </div>
          </div>
          {groups.map((group, index) => (
            <div className={index ? 'mt-6' : ''} key={group.name}>
              <p
                className={`eyebrow mb-2 px-2 ${sidebarCollapsed ? 'lg:hidden' : ''}`}
              >
                {group.name}
              </p>
              <nav className={`flex flex-col gap-1 ${sidebarCollapsed ? 'lg:items-center' : ''}`}>
                {group.items.map((item) => (
                  <NavItemLink
                    collapsed={sidebarCollapsed}
                    icon={item.icon}
                    key={item.to}
                    label={item.label}
                    to={item.to}
                  />
                ))}
              </nav>
            </div>
          ))}
        </div>

        <div
          className={`shrink-0 border-t border-border ${
            sidebarCollapsed ? 'lg:px-2' : 'px-4'
          } py-4`}
        >
          <div
            className={`flex items-center rounded-xl border border-border bg-surface-secondary/70 ${
              sidebarCollapsed ? 'lg:justify-center lg:p-2' : 'justify-between gap-2 p-2.5'
            }`}
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand text-[11px] font-semibold text-white">
                {getInitials(user.fullName)}
              </span>
              <span className={`min-w-0 ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
                <span className="block truncate text-[13px] font-semibold text-ink">
                  {user.fullName}
                </span>
                <span className="block truncate text-[11px] text-faint">{role.label}</span>
              </span>
            </div>
            <button
              aria-label="Sign out"
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-faint transition-colors hover:bg-white hover:text-status-danger-text ${
                sidebarCollapsed ? 'lg:hidden' : ''
              }`}
              onClick={logout}
              title="Sign out"
              type="button"
            >
              <LogOut aria-hidden="true" size={16} />
            </button>
          </div>
        </div>
      </aside>

      <div
        className={`flex min-h-screen min-w-0 flex-col transition-[padding] duration-200 ${
          sidebarCollapsed ? 'lg:pl-[76px]' : 'lg:pl-[252px]'
        }`}
      >
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-border bg-surface/95 px-4 backdrop-blur sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2">
            <button
              aria-controls="dashboard-sidebar"
              aria-expanded={mobileOpen}
              aria-label="Open navigation"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-surface-secondary hover:text-ink lg:hidden"
              onClick={() => setMobileOpen(true)}
              type="button"
            >
              <Menu aria-hidden="true" size={20} />
            </button>
            <button
              aria-controls="dashboard-sidebar"
              aria-expanded={!sidebarCollapsed}
              aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-secondary hover:text-ink lg:flex"
              onClick={() => setSidebarCollapsed((collapsed) => !collapsed)}
              type="button"
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen aria-hidden="true" size={18} />
              ) : (
                <PanelLeftClose aria-hidden="true" size={18} />
              )}
            </button>
            <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-body">
              <span className="hidden shrink-0 text-muted sm:inline">{role.portal}</span>
              <ChevronRight
                aria-hidden="true"
                className="hidden shrink-0 text-faint sm:inline"
                size={14}
              />
              <span className="truncate font-semibold text-ink">
                {currentPage?.label || 'Dashboard'}
              </span>
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            {canViewNotifications && (
              <div className="relative" ref={notificationMenuRef}>
                <button
                  aria-expanded={notificationMenuOpen}
                  aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ''}`}
                  className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-transparent text-muted transition-colors hover:border-border hover:bg-surface-secondary hover:text-ink"
                  onClick={() => {
                    setNotificationMenuOpen((open) => !open);
                    setUserMenuOpen(false);
                  }}
                  type="button"
                >
                  <Bell aria-hidden="true" size={18} />
                  {unreadCount > 0 && (
                    <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-status-danger-text px-1 text-[10px] font-semibold leading-none text-white">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>
                {notificationMenuOpen && (
                  <div className="absolute right-0 top-full z-40 mt-2 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-border bg-surface shadow-pop">
                    <div className="flex items-center justify-between border-b border-border px-4 py-3">
                      <h2 className="text-sm font-semibold text-ink">Notifications</h2>
                      <button
                        className="text-[11px] font-semibold text-brand hover:text-brand-hover disabled:text-faint"
                        disabled={!unreadCount}
                        onClick={markAllAsRead}
                        type="button"
                      >
                        Mark all read
                      </button>
                    </div>
                    <div className="max-h-80 overflow-y-auto p-1.5">
                      {recentNotifications.length ? (
                        recentNotifications.map((notification) => (
                          <Link
                            className={`block rounded-lg px-3 py-2.5 transition-colors hover:bg-surface-secondary ${
                              notification.isRead ? '' : 'bg-brand-tint/60'
                            }`}
                            key={notification.id}
                            onClick={() => markAsRead(notification.id)}
                            to={notification.link || notificationsPath}
                          >
                            <p className="text-[13px] font-semibold text-ink">
                              {notification.title}
                            </p>
                            <p className="mt-1 line-clamp-2 text-small text-muted">
                              {notification.message}
                            </p>
                          </Link>
                        ))
                      ) : (
                        <p className="px-3 py-6 text-center text-sm text-muted">
                          No notifications yet
                        </p>
                      )}
                    </div>
                    <Link
                      className="flex items-center justify-center gap-1 border-t border-border px-3 py-2.5 text-[13px] font-semibold text-brand hover:bg-surface-secondary"
                      to={notificationsPath}
                    >
                      View all
                    </Link>
                  </div>
                )}
              </div>
            )}

            {canViewNotifications && <div className="h-6 w-px bg-border" />}

            <div className="relative" ref={userMenuRef}>
              <button
                aria-expanded={userMenuOpen}
                aria-haspopup="menu"
                className="flex items-center gap-2 rounded-lg border border-transparent p-1 transition-colors hover:border-border hover:bg-surface-secondary"
                onClick={() => setUserMenuOpen((open) => !open)}
                type="button"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-tint text-[11px] font-semibold text-brand ring-1 ring-inset ring-brand/10">
                  {getInitials(user.fullName)}
                </span>
                <span className="hidden max-w-32 truncate text-[13px] font-medium text-ink sm:block">
                  {user.fullName}
                </span>
                <ChevronDown aria-hidden="true" className="hidden text-faint sm:block" size={15} />
              </button>
              {userMenuOpen && (
                <div
                  className="absolute right-0 top-full z-40 mt-2 w-64 overflow-hidden rounded-xl border border-border bg-surface shadow-pop"
                  role="menu"
                >
                  <div className="px-4 py-3">
                    <p className="truncate text-[13px] font-semibold text-ink">
                      {user.fullName}
                    </p>
                    <p className="truncate text-small text-muted">{user.email}</p>
                  </div>
                  <div className="border-t border-border p-1.5">
                    <button
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-[13px] font-medium text-muted transition-colors hover:bg-status-danger-bg hover:text-status-danger-text"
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
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="min-w-0 flex-1 px-4 py-5 sm:px-6 sm:py-6 lg:px-8 lg:py-8">
          <div className="mx-auto w-full max-w-[1240px]">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
