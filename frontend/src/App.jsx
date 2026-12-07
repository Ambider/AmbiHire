import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import DashboardLayout from "./layouts/DashboardLayout.jsx";
import PublicLayout from "./layouts/PublicLayout.jsx";
import AdminDashboardPage from "./pages/admin/DashboardPage.jsx";
import AdminUsersPage from "./pages/admin/UsersPage.jsx";
import AdminJobsPage from "./pages/admin/JobsPage.jsx";
import CandidateDashboardPage from "./pages/candidate/DashboardPage.jsx";
import CandidateProfilePage from "./pages/candidate/ProfilePage.jsx";
import CandidateResumePage from "./pages/candidate/ResumePage.jsx";
import CandidateApplicationsPage from "./pages/candidate/ApplicationsPage.jsx";
import CandidateInterviewsPage from "./pages/candidate/InterviewsPage.jsx";
import NotificationsPage from "./pages/notifications/NotificationsPage.jsx";
import JobsPage from "./pages/public/JobsPage.jsx";
import AuthPage from "./pages/public/AuthPage.jsx";
import JobDetailPage from "./pages/public/JobDetailPage.jsx";
import RecruiterDashboardPage from "./pages/recruiter/DashboardPage.jsx";
import RecruiterJobsPage from "./pages/recruiter/JobsPage.jsx";
import RecruiterJobFormPage from "./pages/recruiter/JobFormPage.jsx";
import RecruiterApplicantsPage from "./pages/recruiter/ApplicantsPage.jsx";
import RecruiterInterviewsPage from "./pages/recruiter/InterviewsPage.jsx";
import LandingPage from "./pages/LandingPage.jsx";
import { useAuth } from "./context/AuthContext.jsx";

const dashboardPaths = {
  CANDIDATE: "/candidate/dashboard",
  RECRUITER: "/recruiter/dashboard",
  SUPER_ADMIN: "/admin/dashboard",
};

function ProtectedRoute({ allowedRole, children }) {
  const { user } = useAuth();
  const location = useLocation();

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (user.role !== allowedRole) {
    return <Navigate to={dashboardPaths[user.role] || "/"} replace />;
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

function PublicJobsRoute() {
  const { user } = useAuth();
  return user?.role === "CANDIDATE" ? (
    <Navigate to="/candidate/jobs" replace />
  ) : (
    <JobsPage />
  );
}

function LandingRoute() {
  const { user } = useAuth();
  return user ? (
    <Navigate to={dashboardPaths[user.role] || "/jobs"} replace />
  ) : (
    <LandingPage />
  );
}

export default function App() {
  return (
    <Routes>
      <Route index element={<LandingRoute />} />

      <Route element={<PublicLayout />}>
        <Route path="jobs" element={<PublicJobsRoute />} />
        <Route path="jobs/:id" element={<JobDetailPage />} />
        <Route path="login" element={<AuthPage />} />
        <Route path="register" element={<AuthPage mode="register" />} />
      </Route>

      <Route path="/candidate" element={<RoleRoutes role="CANDIDATE" />}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<CandidateDashboardPage />} />
        <Route path="jobs" element={<JobsPage />} />
        <Route path="profile" element={<CandidateProfilePage />} />
        <Route path="resume" element={<CandidateResumePage />} />
        <Route path="applications" element={<CandidateApplicationsPage />} />
        <Route path="interviews" element={<CandidateInterviewsPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
      </Route>
      <Route path="/recruiter" element={<RoleRoutes role="RECRUITER" />}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<RecruiterDashboardPage />} />
        <Route path="jobs" element={<RecruiterJobsPage />} />
        <Route path="jobs/new" element={<RecruiterJobFormPage />} />
        <Route path="jobs/:id/edit" element={<RecruiterJobFormPage />} />
        <Route
          path="jobs/:id/applicants"
          element={<RecruiterApplicantsPage />}
        />
        <Route path="interviews" element={<RecruiterInterviewsPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
      </Route>
      <Route path="/admin" element={<RoleRoutes role="SUPER_ADMIN" />}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<AdminDashboardPage />} />
        <Route path="users" element={<AdminUsersPage />} />
        <Route path="jobs" element={<AdminJobsPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
