import { useEffect, useRef, useState } from 'react';
import {
  Bell,
  BriefcaseBusiness,
  CalendarDays,
  ChevronDown,
  ClipboardList,
  FileText,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  UserRound,
  Users,
  X,
} from 'lucide-react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useNotifications } from '../context/NotificationContext.jsx';

const navigation = {
  CANDIDATE: [
    { label: 'Dashboard', to: '/candidate/dashboard', icon: LayoutDashboard },
    { label: 'Browse Jobs', to: '/candidate/jobs', icon: BriefcaseBusiness },
    { label: 'Internships', to: '/candidate/internships', icon: GraduationCap },
    { label: 'My Applications', to: '/candidate/applications', icon: ClipboardList },
    { label: 'My Interviews', to: '/candidate/interviews', icon: CalendarDays },
    { label: 'My Profile', to: '/candidate/profile', icon: UserRound },
    { label: 'Resume', to: '/candidate/resume', icon: FileText },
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
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [isMobileViewport, setIsMobileViewport] = useState(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(max-width: 767px)').matches,
  );
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [notificationMenuOpen, setNotificationMenuOpen] = useState(false);
  const userMenuRef = useRef(null);
  const notificationMenuRef = useRef(null);
  const sidebarRef = useRef(null);
  const mobileMenuButtonRef = useRef(null);
  const isCandidate = user.role === 'CANDIDATE';
  const isRecruiter = user.role === 'RECRUITER';
  const isWorkspace = isCandidate || isRecruiter;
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
  const mobileDrawerClosed =
    isWorkspace && isMobileViewport && !mobileSidebarOpen;
  const sidebarClass = isCandidate
    ? `fixed inset-y-0 left-0 z-40 flex h-screen w-[min(84vw,288px)] shrink-0 flex-col border-r border-[#E8E2DC] bg-white p-4 shadow-xl transition-transform duration-300 ease-out md:sticky md:top-0 md:z-20 md:h-screen md:w-[264px] md:flex-none md:translate-x-0 md:shadow-none ${
        mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full'
      }`
    : isRecruiter
      ? `fixed inset-y-0 left-0 z-40 flex h-screen w-[min(84vw,288px)] shrink-0 flex-col border-r border-[#E8E2DC] bg-white p-4 shadow-xl transition-[transform,width] duration-300 ease-out md:sticky md:top-0 md:z-20 md:h-screen md:flex-none md:translate-x-0 md:shadow-none ${
          mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full'
        } ${sidebarCollapsed ? 'md:w-[78px]' : 'md:w-[264px]'}`
      : `flex flex-col border-b border-[#E8E2DC] bg-white transition-all duration-200 md:sticky md:top-0 md:h-screen md:flex-none md:border-b-0 md:border-r ${
        sidebarCollapsed
          ? 'w-full p-2 md:w-[72px]'
          : 'w-full p-4 md:w-[250px]'
      }`;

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

  useEffect(() => {
    setMobileSidebarOpen(false);
  }, [pathname]);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(max-width: 767px)');
    const updateViewport = () => setIsMobileViewport(mediaQuery.matches);
    updateViewport();

    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener('change', updateViewport);
      return () => mediaQuery.removeEventListener('change', updateViewport);
    }

    mediaQuery.addListener(updateViewport);
    return () => mediaQuery.removeListener(updateViewport);
  }, []);

  useEffect(() => {
    if (!isWorkspace || !mobileSidebarOpen) return undefined;

    if (isMobileViewport) sidebarRef.current?.querySelector('a')?.focus();

    function handleDrawerKeyDown(event) {
      if (event.key === 'Escape') {
        setMobileSidebarOpen(false);
        return;
      }
      if (event.key !== 'Tab' || !isMobileViewport) return;

      const sidebar = sidebarRef.current;
      if (!sidebar) return;

      const focusableElements = Array.from(
        sidebar.querySelectorAll('a[href], button:not([disabled])'),
      ).filter(
        (element) =>
          element.tabIndex >= 0 && element.getClientRects().length > 0,
      );
      if (!focusableElements.length) return;

      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];
      const focusIsOutside = !sidebar.contains(document.activeElement);

      if (
        event.shiftKey &&
        (document.activeElement === firstElement || focusIsOutside)
      ) {
        event.preventDefault();
        lastElement.focus();
      } else if (
        !event.shiftKey &&
        (document.activeElement === lastElement || focusIsOutside)
      ) {
        event.preventDefault();
        firstElement.focus();
      }
    }

    document.addEventListener('keydown', handleDrawerKeyDown);
    return () => {
      document.removeEventListener('keydown', handleDrawerKeyDown);
      if (isMobileViewport) mobileMenuButtonRef.current?.focus();
    };
  }, [isWorkspace, isMobileViewport, mobileSidebarOpen]);

  return (
    <div
      className={`min-h-screen md:flex ${
        isCandidate
          ? 'candidate-shell bg-[#F4F1EE]'
          : isRecruiter
            ? 'bg-[#F4F1EE]'
            : 'bg-canvas'
      }`}
    >
      {isWorkspace && mobileSidebarOpen && (
        <button
          aria-hidden="true"
          aria-label="Close navigation"
          className="fixed inset-0 z-30 bg-[#26211E]/35 md:hidden"
          onClick={() => setMobileSidebarOpen(false)}
          tabIndex={-1}
          type="button"
        />
      )}
      <aside
        className={sidebarClass}
        id="dashboard-sidebar"
        aria-label={
          isCandidate
            ? 'Candidate navigation'
            : isRecruiter
              ? 'Recruiter navigation'
              : undefined
        }
        aria-hidden={mobileDrawerClosed || undefined}
        aria-modal={
          isWorkspace && isMobileViewport && mobileSidebarOpen
            ? true
            : undefined
        }
        role={isWorkspace && isMobileViewport ? 'dialog' : undefined}
        ref={sidebarRef}
      >
        <div
          className={`flex ${
            sidebarCollapsed && isRecruiter
              ? 'md:flex-col-reverse md:items-center md:gap-2'
              : sidebarCollapsed && !isCandidate
                ? 'flex-col-reverse items-center gap-2'
              : 'items-center justify-between'
          }`}
        >
          <NavLink
            className="flex items-center gap-3"
            title={sidebarCollapsed ? 'AmbiHire' : undefined}
            tabIndex={mobileDrawerClosed ? -1 : undefined}
            to="/"
          >
            <span
              className={
                isWorkspace
                  ? 'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#CC4E0B] text-white'
                  : 'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary text-white'
              }
            >
              <BriefcaseBusiness aria-hidden="true" size={18} />
            </span>
            {(!sidebarCollapsed || isWorkspace) && (
              <span
                className={`min-w-0 ${
                  sidebarCollapsed && isRecruiter ? 'md:hidden' : ''
                }`}
              >
                <span
                  className={`block text-lg font-semibold leading-tight ${
                    isWorkspace ? 'text-[#26211E]' : 'text-primary'
                  }`}
                >
                  AmbiHire
                </span>
                <span
                  className={
                    isWorkspace
                      ? 'mt-1 inline-block text-[11px] text-[#665C56]'
                      : 'mt-1 inline-block rounded-full bg-primary-tint px-2 py-0.5 text-[10px] font-semibold tracking-wide text-primary'
                  }
                >
                  {isCandidate
                    ? 'Candidate workspace'
                    : isRecruiter
                      ? 'Recruiter workspace'
                      : roleLabel}
                </span>
              </span>
            )}
          </NavLink>
          <div className="flex items-center gap-1">
            {isWorkspace && (
              <button
                aria-label="Close navigation"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-[#665C56] transition-colors hover:bg-[#FDF1E8] hover:text-[#26211E] md:hidden"
                onClick={() => setMobileSidebarOpen(false)}
                tabIndex={mobileDrawerClosed ? -1 : undefined}
                type="button"
              >
                <X aria-hidden="true" size={19} />
              </button>
            )}
            {!isCandidate && (
              <button
                aria-controls="dashboard-sidebar"
                aria-expanded={!sidebarCollapsed}
                aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                className={`h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors ${
                  isRecruiter
                    ? 'hidden text-[#665C56] hover:bg-[#FDF1E8] hover:text-[#26211E] md:flex'
                    : 'flex text-muted hover:bg-canvas hover:text-primary'
                }`}
                onClick={() => setSidebarCollapsed((collapsed) => !collapsed)}
                type="button"
              >
                <Menu aria-hidden="true" size={20} />
              </button>
            )}
          </div>
        </div>

        <nav
          className={
            isWorkspace
              ? `mt-8 flex flex-col gap-1 overflow-y-auto ${
                  sidebarCollapsed && isRecruiter ? 'md:items-center' : ''
                }`
              : `mt-6 flex gap-1 overflow-x-auto md:flex-col md:overflow-visible ${
                  sidebarCollapsed ? 'items-center justify-center' : ''
                }`
          }
        >
          {links.map(({ label, to, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              title={sidebarCollapsed && isRecruiter ? label : undefined}
              onClick={() => isWorkspace && setMobileSidebarOpen(false)}
              tabIndex={mobileDrawerClosed ? -1 : undefined}
              className={({ isActive }) =>
                isWorkspace
                  ? `flex min-h-11 shrink-0 items-center gap-3 rounded-xl px-3 text-sm transition-colors duration-200 ${
                      sidebarCollapsed && isRecruiter
                        ? 'md:justify-center md:px-0'
                        : ''
                    } ${
                      isActive
                        ? 'bg-[#FDF1E8] font-semibold text-[#A93E06]'
                        : 'font-medium text-[#665C56] hover:bg-[#FDF1E8] hover:text-[#26211E]'
                    }`
                  : `flex shrink-0 items-center border-l-[3px] py-2.5 text-sm font-medium transition-colors ${
                      sidebarCollapsed ? 'justify-center px-2' : 'gap-3 px-3'
                    } ${
                      isActive
                        ? 'border-primary bg-[#FDF1E8] text-primary'
                        : 'border-transparent text-muted hover:text-primary'
                    }`
              }
            >
              <Icon aria-hidden="true" size={18} />
              <span
                className={
                  sidebarCollapsed && isRecruiter ? 'md:sr-only' : ''
                }
              >
                {label}
              </span>
            </NavLink>
          ))}
        </nav>

        {isWorkspace && (
          <div
            aria-label={isCandidate ? 'Candidate account' : 'Recruiter account'}
            className="mt-auto border-t border-[#E8E2DC] pt-4"
          >
            <div className="flex items-center gap-3 rounded-xl p-2">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FDF1E8] text-sm font-semibold text-[#CC4E0B]">
                {getInitials(user.fullName)}
              </span>
              <span
                className={`min-w-0 ${
                  sidebarCollapsed && isRecruiter ? 'md:sr-only' : ''
                }`}
              >
                <span className="block truncate text-sm font-semibold text-[#26211E]">
                  {user.fullName || (isCandidate ? 'Candidate' : 'Recruiter')}
                </span>
                <span className="block truncate text-xs text-[#665C56]">
                  {user.email}
                </span>
              </span>
            </div>
          </div>
        )}
      </aside>

      <div className="min-w-0 flex-1">
        <header
          className={`sticky top-0 z-10 flex items-center justify-between border-b ${
            isWorkspace
              ? 'h-[68px] border-[#E8E2DC] bg-white/95 px-4 backdrop-blur sm:px-6 lg:px-8'
              : 'h-16 border-[#E8E2DC] bg-white px-4 md:px-8'
          }`}
        >
          <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
            {isWorkspace && (
              <button
                aria-controls="dashboard-sidebar"
                aria-expanded={mobileSidebarOpen}
                aria-label="Open navigation"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E8E2DC] text-[#26211E] transition-colors hover:bg-[#FDF1E8] md:hidden"
                onClick={() => setMobileSidebarOpen(true)}
                ref={mobileMenuButtonRef}
                type="button"
              >
                <Menu aria-hidden="true" size={19} />
              </button>
            )}
            <h1
              className={`truncate font-semibold ${
                isWorkspace
                  ? 'min-w-0 whitespace-nowrap text-[15px] text-[#26211E] sm:text-base'
                  : 'text-lg text-ink'
              }`}
            >
              {currentPage?.label || 'Dashboard'}
            </h1>
          </div>

          <div
            className={`flex shrink-0 items-center ${
              isWorkspace ? 'gap-1 sm:gap-2' : 'gap-2'
            }`}
          >
            {canViewNotifications && (
              <div className="relative shrink-0" ref={notificationMenuRef}>
                <button
                  aria-expanded={notificationMenuOpen}
                  aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ''}`}
                  className={`relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors ${
                    isWorkspace
                      ? 'text-[#665C56] hover:bg-[#FDF1E8] hover:text-[#26211E]'
                      : 'rounded-full text-muted hover:bg-canvas hover:text-primary'
                  }`}
                  onClick={() => {
                    setNotificationMenuOpen((open) => !open);
                    setUserMenuOpen(false);
                  }}
                  type="button"
                >
                  <Bell aria-hidden="true" size={20} />
                  {unreadCount > 0 && (
                    <span
                      className={`absolute right-0 top-0 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-semibold leading-none text-white ${
                        isWorkspace ? 'bg-[#CC4E0B]' : 'bg-primary'
                      }`}
                    >
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>
                {notificationMenuOpen && (
                  <div
                    className={`absolute right-0 top-full z-20 mt-2 w-80 max-w-[calc(100vw-2rem)] border bg-white p-2 ${
                      isWorkspace
                        ? 'rounded-xl border-[#E8E2DC] shadow-[0_12px_32px_rgba(38,33,30,0.12)]'
                        : 'rounded-lg border-[#E8E2DC] shadow-md'
                    }`}
                  >
                    <div className="flex items-center justify-between px-3 py-2">
                      <h2
                        className={`text-sm font-semibold ${
                          isWorkspace ? 'text-[#26211E]' : 'text-ink'
                        }`}
                      >
                        Notifications
                      </h2>
                      <button
                        className={`text-xs font-medium ${
                          isWorkspace
                            ? 'text-[#CC4E0B] hover:text-[#A93E06]'
                            : 'text-primary hover:text-primary-hover'
                        }`}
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
                            className={`block rounded-md px-3 py-2.5 ${
                              isWorkspace
                                ? 'hover:bg-[#FDF1E8]'
                                : 'hover:bg-[#FDF1E8]'
                            } ${
                              notification.isRead
                                ? ''
                                : isWorkspace
                                  ? 'bg-[#FDF1E8]/60'
                                  : 'bg-[#FDF1E8]/60'
                            }`}
                            key={notification.id}
                            onClick={() => {
                              markAsRead(notification.id);
                              setNotificationMenuOpen(false);
                            }}
                            to={notification.link || notificationsPath}
                          >
                            <p
                              className={`text-sm font-medium ${
                                isWorkspace ? 'text-[#26211E]' : 'text-ink'
                              }`}
                            >
                              {notification.title}
                            </p>
                            <p
                              className={`mt-1 line-clamp-2 text-xs ${
                                isWorkspace ? 'text-[#665C56]' : 'text-muted'
                              }`}
                            >
                              {notification.message}
                            </p>
                          </Link>
                        ))
                      ) : (
                        <p
                          className={`px-3 py-5 text-center text-sm ${
                            isWorkspace ? 'text-[#665C56]' : 'text-muted'
                          }`}
                        >
                          No notifications yet
                        </p>
                      )}
                    </div>
                    <Link
                      className={`mt-1 flex items-center justify-center border-t px-3 pt-3 text-sm font-medium ${
                        isWorkspace
                          ? 'border-[#E8E2DC] text-[#CC4E0B] hover:text-[#A93E06]'
                          : 'border-[#E8E2DC] text-primary hover:text-primary-hover'
                      }`}
                      onClick={() => setNotificationMenuOpen(false)}
                      to={notificationsPath}
                    >
                      View all
                    </Link>
                  </div>
                )}
              </div>
            )}
            <div className="relative shrink-0" ref={userMenuRef}>
              <button
                aria-expanded={userMenuOpen}
                aria-haspopup="menu"
                className={`flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border py-1 pl-1 pr-2 transition-colors sm:pr-3 ${
                  isWorkspace
                    ? 'border-[#E8E2DC] hover:bg-[#FDF1E8]'
                    : 'border-[#E8E2DC] hover:bg-canvas'
                }`}
                onClick={() => setUserMenuOpen((open) => !open)}
                type="button"
              >
                <span
                  className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold text-white ${
                    isWorkspace ? 'bg-[#CC4E0B]' : 'bg-primary'
                  }`}
                >
                  {getInitials(user.fullName)}
                </span>
                <span
                  className={`max-w-32 truncate text-sm font-medium text-ink ${
                    isWorkspace ? 'hidden sm:block' : ''
                  }`}
                >
                  {user.fullName}
                </span>
                <ChevronDown aria-hidden="true" className="text-muted" size={16} />
              </button>
              {userMenuOpen && (
                <div
                  className={`absolute right-0 top-full z-20 mt-2 w-60 border bg-white p-2 ${
                    isWorkspace
                      ? 'rounded-xl border-[#E8E2DC] shadow-[0_12px_32px_rgba(38,33,30,0.12)]'
                      : 'rounded-lg border-[#E8E2DC] shadow-md'
                  }`}
                  role="menu"
                >
                  <div className="px-3 py-2">
                    <p className="truncate text-sm font-medium text-ink">
                      {user.fullName}
                    </p>
                    <p className="truncate text-xs text-muted">{user.email}</p>
                  </div>
                  {isCandidate && (
                    <Link
                      className="block rounded-lg px-3 py-2 text-sm font-medium text-[#26211E] transition-colors hover:bg-[#FDF1E8]"
                      onClick={() => setUserMenuOpen(false)}
                      role="menuitem"
                      to="/candidate/profile"
                    >
                      My Profile
                    </Link>
                  )}
                  <div className="my-1 border-t border-[#E8E2DC]" />
                  <button
                    className={`flex w-full items-center gap-2 px-3 py-2 text-sm transition-colors ${
                      isWorkspace
                        ? 'rounded-lg text-[#665C56] hover:bg-[#FDF1E8] hover:text-[#26211E]'
                        : 'rounded-md text-muted hover:bg-canvas hover:text-primary'
                    }`}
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
        <main
          className={`min-w-0 ${
            isWorkspace
              ? 'p-4 sm:px-6 sm:py-7 lg:px-8 lg:py-8'
              : 'p-4 md:p-8'
          }`}
        >
          <Outlet />
        </main>
      </div>
    </div>
  );
}
