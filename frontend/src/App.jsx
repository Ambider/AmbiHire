import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import DashboardLayout from './layouts/DashboardLayout.jsx';
import PublicLayout from './layouts/PublicLayout.jsx';
import AdminDashboardPage from './pages/admin/DashboardPage.jsx';
import AdminUsersPage from './pages/admin/UsersPage.jsx';
import AdminJobsPage from './pages/admin/JobsPage.jsx';
import CandidateDashboardPage from './pages/candidate/DashboardPage.jsx';
import CandidateJobsPage from './pages/candidate/JobsPage.jsx';
import CandidateProfilePage from './pages/candidate/ProfilePage.jsx';
import CandidateResumePage from './pages/candidate/ResumePage.jsx';
import CandidateApplicationsPage from './pages/candidate/ApplicationsPage.jsx';
import CandidateInterviewsPage from './pages/candidate/InterviewsPage.jsx';
import NotificationsPage from './pages/notifications/NotificationsPage.jsx';
import JobsPage from './pages/public/JobsPage.jsx';
import LandingPage from './pages/public/LandingPage.jsx';
import AuthPage from './pages/public/AuthPage.jsx';
import JobDetailPage from './pages/public/JobDetailPage.jsx';
import { useAuth } from './context/AuthContext.jsx';

const CandidateInternshipsPage = lazy(
  () => import('./pages/candidate/InternshipsPage.jsx'),
);
const CandidateInternshipDetailPage = lazy(
  () => import('./pages/candidate/InternshipDetailPage.jsx'),
);
const RecruiterDashboardPage = lazy(
  () => import('./pages/recruiter/DashboardPage.jsx'),
);
const RecruiterJobsPage = lazy(() => import('./pages/recruiter/JobsPage.jsx'));
const RecruiterJobFormPage = lazy(
  () => import('./pages/recruiter/JobFormPage.jsx'),
);
const RecruiterApplicantsPage = lazy(
  () => import('./pages/recruiter/ApplicantsPage.jsx'),
);
const RecruiterInterviewsPage = lazy(
  () => import('./pages/recruiter/InterviewsPage.jsx'),
);

const dashboardPaths = {
  CANDIDATE: '/candidate/dashboard',
  RECRUITER: '/recruiter/dashboard',
  SUPER_ADMIN: '/admin/dashboard',
};

function ProtectedRoute({ allowedRole, children }) {
  const { user } = useAuth();
  const location = useLocation();

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (user.role !== allowedRole) {
    return <Navigate to={dashboardPaths[user.role] || '/'} replace />;
  }

  return children;
}

function RoleRoutes({ role }) {
  return (
    <ProtectedRoute allowedRole={role}>
      <DashboardLayout />
    </ProtectedRoute>
  );
}

function RouteLoading() {
  return (
    <div
      className="p-6 text-sm text-[#665C56]"
      role="status"
    >
      Loading page...
    </div>
  );
}

function PublicJobsRoute() {
  const { user } = useAuth();
  return user?.role === 'CANDIDATE' ? (
    <Navigate to="/candidate/jobs" replace />
  ) : (
    <JobsPage />
  );
}

export default function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route index element={<LandingPage />} />
        <Route path="jobs" element={<PublicJobsRoute />} />
        <Route path="jobs/:id" element={<JobDetailPage />} />
        <Route path="login" element={<AuthPage />} />
        <Route path="register" element={<AuthPage mode="register" />} />
      </Route>

      <Route
        path="/candidate"
        element={<RoleRoutes role="CANDIDATE" />}
      >
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<CandidateDashboardPage />} />
        <Route path="jobs" element={<CandidateJobsPage />} />
        <Route
          path="internships"
          element={
            <Suspense fallback={<RouteLoading />}>
              <CandidateInternshipsPage />
            </Suspense>
          }
        />
        <Route
          path="internships/:id"
          element={
            <Suspense fallback={<RouteLoading />}>
              <CandidateInternshipDetailPage />
            </Suspense>
          }
        />
        <Route path="profile" element={<CandidateProfilePage />} />
        <Route path="resume" element={<CandidateResumePage />} />
        <Route path="applications" element={<CandidateApplicationsPage />} />
        <Route path="interviews" element={<CandidateInterviewsPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
      </Route>
      <Route
        path="/recruiter"
        element={<RoleRoutes role="RECRUITER" />}
      >
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route
          path="dashboard"
          element={
            <Suspense fallback={<RouteLoading />}>
              <RecruiterDashboardPage />
            </Suspense>
          }
        />
        <Route
          path="jobs"
          element={
            <Suspense fallback={<RouteLoading />}>
              <RecruiterJobsPage />
            </Suspense>
          }
        />
        <Route
          path="jobs/new"
          element={
            <Suspense fallback={<RouteLoading />}>
              <RecruiterJobFormPage />
            </Suspense>
          }
        />
        <Route
          path="jobs/:id/edit"
          element={
            <Suspense fallback={<RouteLoading />}>
              <RecruiterJobFormPage />
            </Suspense>
          }
        />
        <Route
          path="jobs/:id/applicants"
          element={
            <Suspense fallback={<RouteLoading />}>
              <RecruiterApplicantsPage />
            </Suspense>
          }
        />
        <Route
          path="interviews"
          element={
            <Suspense fallback={<RouteLoading />}>
              <RecruiterInterviewsPage />
            </Suspense>
          }
        />
        <Route path="notifications" element={<NotificationsPage />} />
      </Route>
      <Route
        path="/admin"
        element={<RoleRoutes role="SUPER_ADMIN" />}
      >
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<AdminDashboardPage />} />
        <Route path="users" element={<AdminUsersPage />} />
        <Route path="jobs" element={<AdminJobsPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
