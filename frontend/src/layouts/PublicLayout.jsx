import { Link, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const dashboardPaths = {
  CANDIDATE: '/candidate/dashboard',
  RECRUITER: '/recruiter/dashboard',
  SUPER_ADMIN: '/admin/dashboard',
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

export default function PublicLayout() {
  const { user, logout } = useAuth();
  const isLandingPage = useLocation().pathname === '/';

  return (
    <div className="min-h-screen bg-canvas">
      <header
        className={
          isLandingPage
            ? 'relative z-20 border-b border-[#E8EEF2] bg-white/90 backdrop-blur'
            : 'border-b border-border bg-white'
        }
      >
        <div
          className={`mx-auto grid grid-cols-2 items-center gap-y-3 px-4 py-4 sm:gap-y-0 ${
            isLandingPage
              ? 'max-w-7xl sm:grid-cols-3 sm:px-6 lg:px-8'
              : 'max-w-6xl sm:grid-cols-3'
          }`}
        >
          <Link
            className={`inline-flex w-fit items-center gap-2 font-semibold ${
              isLandingPage
                ? 'text-lg text-[#142B4A] sm:text-xl'
                : 'text-xl text-primary'
            }`}
            to="/"
          >
            AmbiHire
          </Link>
          <nav className="col-span-2 row-start-2 justify-self-center text-sm sm:col-span-1 sm:col-start-2 sm:row-start-1">
            <Link
              className={`font-medium transition-colors ${
                isLandingPage
                  ? 'text-[#52657A] hover:text-[#0F7F77]'
                  : 'text-muted hover:text-primary'
              }`}
              to={user?.role === 'CANDIDATE' ? '/candidate/jobs' : '/jobs'}
            >
              Jobs
            </Link>
          </nav>
          <nav
            className={`col-start-2 row-start-1 flex items-center justify-self-end gap-1 text-xs sm:col-start-3 sm:gap-3 sm:text-sm ${
              isLandingPage ? 'gap-2 sm:gap-4' : ''
            }`}
          >
            {user ? (
              <>
                <Link
                  className={`whitespace-nowrap rounded-lg px-2 py-1.5 font-semibold transition-colors sm:px-4 sm:py-2 ${
                    isLandingPage
                      ? 'bg-[#142B4A] text-white hover:bg-[#203D62]'
                      : 'bg-primary text-white hover:bg-primary-hover'
                  }`}
                  to={dashboardPaths[user.role] || '/'}
                >
                  Dashboard
                </Link>
                <div className="flex items-center gap-1 sm:gap-2">
                  <span
                    className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold text-white sm:h-9 sm:w-9 ${
                      isLandingPage ? 'bg-[#0F9D91]' : 'bg-primary'
                    }`}
                  >
                    {getInitials(user.fullName)}
                  </span>
                  <span className="max-w-10 truncate text-[10px] font-medium text-ink sm:max-w-32 sm:text-sm">
                    {user.fullName}
                  </span>
                </div>
                <button
                  className={`whitespace-nowrap font-medium transition-colors sm:text-sm ${
                    isLandingPage
                      ? 'text-[#64748B] hover:text-[#0F7F77]'
                      : 'text-muted hover:text-primary'
                  }`}
                  onClick={logout}
                  type="button"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <Link
                  className={`font-medium transition-colors sm:text-sm ${
                    isLandingPage
                      ? 'text-[#64748B] hover:text-[#0F7F77]'
                      : 'text-muted hover:text-primary'
                  }`}
                  to="/login"
                >
                  Login
                </Link>
                <Link
                  className={`whitespace-nowrap rounded-lg px-3 py-1.5 font-semibold transition-colors sm:px-4 sm:py-2 ${
                    isLandingPage
                      ? 'bg-[#0F9D91] text-white hover:bg-[#0D8B81]'
                      : 'bg-primary text-white hover:bg-primary-hover'
                  }`}
                  to="/register"
                >
                  Register
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>
      <main
        className={
          isLandingPage
            ? 'w-full'
            : 'mx-auto max-w-6xl px-4 py-8'
        }
      >
        <Outlet />
      </main>
    </div>
  );
}
