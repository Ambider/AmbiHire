import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Badge from '../../components/ui/Badge.jsx';
import Card from '../../components/ui/Card.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { getRecruiterDashboard } from '../../services/recruiter.js';

const statLabels = [
  ['activeJobs', 'Active Jobs'],
  ['totalApplicants', 'Total Applicants'],
  ['shortlisted', 'Shortlisted'],
  ['upcomingInterviews', 'Upcoming Interviews'],
];

export default function RecruiterDashboardPage() {
  const { user } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    getRecruiterDashboard(user.id)
      .then(setDashboard)
      .catch((requestError) => {
        setError(requestError.message || 'Unable to load your dashboard.');
      });
  }, [user.id]);

  return (
    <div className="space-y-6">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold">Recruiter Dashboard</h1>
          <p className="mt-1 text-sm text-muted">
            Welcome, {user.fullName || 'Recruiter'}
          </p>
        </div>
        <Link
          className="self-start rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-hover sm:self-auto"
          to="/recruiter/jobs/new"
        >
          Post a Job
        </Link>
      </header>

      {error && (
        <Card className="p-4 text-sm text-red-700" role="alert">
          {error}
        </Card>
      )}

      <section
        aria-label="Recruiter statistics"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {statLabels.map(([key, label]) => (
          <Card className="p-5" key={key}>
            <p className="text-sm text-muted">{label}</p>
            <p className="mt-2 text-2xl font-semibold">
              {dashboard ? dashboard[key] ?? 0 : '—'}
            </p>
          </Card>
        ))}
      </section>

      <Card className="overflow-hidden">
        <div className="border-b border-border px-5 py-4">
          <h2 className="font-semibold">Recent Applicants</h2>
        </div>
        {dashboard?.recentApplicants?.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="bg-white text-xs uppercase text-muted">
                <tr>
                  <th className="px-5 py-3 font-medium">Candidate Name</th>
                  <th className="px-5 py-3 font-medium">Job Title</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {dashboard.recentApplicants.map((applicant) => (
                  <tr key={applicant.id}>
                    <td className="px-5 py-4 font-medium text-ink">
                      {applicant.candidateName}
                    </td>
                    <td className="px-5 py-4 text-muted">
                      {applicant.jobTitle}
                    </td>
                    <td className="px-5 py-4">
                      <Badge>{applicant.status}</Badge>
                    </td>
                    <td className="px-5 py-4">
                      <Link
                        className="font-medium text-primary hover:text-primary-hover"
                        to={`/recruiter/jobs/${applicant.jobId}/applicants`}
                      >
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : dashboard ? (
          <p className="p-5 text-sm text-muted">No applicants yet.</p>
        ) : (
          <p className="p-5 text-sm text-muted">Loading applicants...</p>
        )}
      </Card>
    </div>
  );
}
