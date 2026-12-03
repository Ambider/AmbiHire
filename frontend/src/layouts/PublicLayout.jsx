import { Link, Outlet } from 'react-router-dom';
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

  return (
    <div className="min-h-screen bg-canvas">
      <header className="border-b border-border bg-white">
        <div className="mx-auto grid max-w-6xl grid-cols-2 items-center gap-y-3 px-4 py-4 sm:grid-cols-3 sm:gap-y-0">
          <Link className="text-xl font-semibold text-primary" to="/">
            AmbiHire
          </Link>
          <nav className="col-span-2 row-start-2 justify-self-center text-sm sm:col-span-1 sm:col-start-2 sm:row-start-1">
            <Link
              className="text-muted hover:text-primary"
              to={user?.role === 'CANDIDATE' ? '/candidate/jobs' : '/jobs'}
            >
              Jobs
            </Link>
          </nav>
          <nav className="col-start-2 row-start-1 flex items-center justify-self-end gap-1 text-xs sm:col-start-3 sm:gap-3 sm:text-sm">
            {user ? (
              <>
                <Link
                  className="whitespace-nowrap rounded-lg bg-primary px-2 py-1.5 font-medium text-white hover:bg-primary-hover sm:px-4 sm:py-2"
                  to={dashboardPaths[user.role] || '/'}
                >
                  Dashboard
                </Link>
                <div className="flex items-center gap-1 sm:gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-xs font-semibold text-white sm:h-9 sm:w-9">
                    {getInitials(user.fullName)}
                  </span>
                  <span className="max-w-10 truncate text-[10px] font-medium text-ink sm:max-w-32 sm:text-sm">
                    {user.fullName}
                  </span>
                </div>
                <button
                  className="whitespace-nowrap font-medium text-muted hover:text-primary sm:text-sm"
                  onClick={logout}
                  type="button"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <Link
                  className="text-muted hover:text-primary sm:text-sm"
                  to="/login"
                >
                  Login
                </Link>
                <Link
                  className="rounded-lg bg-primary px-4 py-2 font-medium text-white hover:bg-primary-hover"
                  to="/register"
                >
                  Register
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">
        <Outlet />
      </main>
    </div>
  );
}
