import { useEffect, useState } from 'react';
import Badge from '../../components/ui/Badge.jsx';
import Card from '../../components/ui/Card.jsx';
import { getAdminDashboard } from '../../services/admin.js';

const statLabels = [
  ['totalCandidates', 'Total Candidates'],
  ['totalRecruiters', 'Total Recruiters'],
  ['activeJobs', 'Active Jobs'],
  ['totalApplications', 'Total Applications'],
];

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? '—'
    : new Intl.DateTimeFormat('en', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }).format(date);
}

export default function AdminDashboardPage() {
  const [dashboard, setDashboard] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    getAdminDashboard()
      .then(setDashboard)
      .catch((requestError) => {
        setError(requestError.message || 'Unable to load platform statistics.');
      });
  }, []);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold">Admin Dashboard</h1>
        <p className="mt-1 text-sm text-muted">
          Overview of the AmbiHire platform.
        </p>
      </header>

      {error && (
        <Card className="p-4 text-sm text-[#9E2105]" role="alert">
          {error}
        </Card>
      )}

      <section
        aria-label="Platform statistics"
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
          <h2 className="font-semibold">Recent Signups</h2>
        </div>
        {dashboard?.recentSignups?.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="bg-white text-xs uppercase text-muted">
                <tr>
                  <th className="px-5 py-3 font-medium">Name</th>
                  <th className="px-5 py-3 font-medium">Email</th>
                  <th className="px-5 py-3 font-medium">Role</th>
                  <th className="px-5 py-3 font-medium">Joined Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {dashboard.recentSignups.map((user) => (
                  <tr key={user.id}>
                    <td className="px-5 py-4 font-medium text-ink">
                      {user.fullName}
                    </td>
                    <td className="px-5 py-4 text-muted">{user.email}</td>
                    <td className="px-5 py-4">
                      <Badge>{user.role}</Badge>
                    </td>
                    <td className="px-5 py-4 text-muted">
                      {formatDate(user.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : dashboard ? (
          <p className="p-5 text-sm text-muted">No recent signups.</p>
        ) : (
          <p className="p-5 text-sm text-muted">Loading signups...</p>
        )}
      </Card>
    </div>
  );
}
