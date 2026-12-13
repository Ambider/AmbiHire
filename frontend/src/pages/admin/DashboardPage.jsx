import { useEffect, useState } from 'react';
import { Briefcase, ClipboardList, UserCheck, Users } from 'lucide-react';
import Badge from '../../components/ui/Badge.jsx';
import Card from '../../components/ui/Card.jsx';
import CardHeader from '../../components/ui/CardHeader.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import PageHeader from '../../components/ui/PageHeader.jsx';
import StatCard from '../../components/ui/StatCard.jsx';
import { getAdminDashboard } from '../../services/admin.js';

const statLabels = [
  ['totalCandidates', 'Total candidates', Users, 'brand', 'Registered talent'],
  ['totalRecruiters', 'Total recruiters', UserCheck, 'accent', 'Hiring accounts'],
  ['activeJobs', 'Active jobs', Briefcase, 'success', 'Open requisitions'],
  ['totalApplications', 'Total applications', ClipboardList, 'neutral', 'Platform-wide'],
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
      <PageHeader
        description="Platform-wide numbers and the newest accounts created on AmbiHire."
        eyebrow="Admin console"
        title="Platform overview"
      />

      {error && (
        <Card className="p-4 text-body text-status-danger-text" role="alert">
          {error}
        </Card>
      )}

      <section aria-label="Platform statistics" className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {statLabels.map(([key, label, Icon, tone, hint]) => (
          <StatCard
            hint={hint}
            icon={Icon}
            key={key}
            label={label}
            tone={tone}
            value={dashboard ? dashboard[key] ?? 0 : '—'}
          />
        ))}
      </section>

      <Card className="overflow-hidden">
        <CardHeader
          description="The most recent candidate and recruiter accounts"
          icon={Users}
          title="Recent signups"
        />
        {dashboard?.recentSignups?.length ? (
          <div className="overflow-x-auto">
            <table className="tbl min-w-[560px]">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Joined</th>
                </tr>
              </thead>
              <tbody>
                {dashboard.recentSignups.map((user) => (
                  <tr key={user.id}>
                    <td>
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-secondary text-[10.5px] font-semibold text-muted">
                          {getInitials(user.fullName)}
                        </span>
                        <span className="font-semibold text-ink">{user.fullName}</span>
                      </div>
                    </td>
                    <td className="text-muted">{user.email}</td>
                    <td>
                      <Badge>{user.role}</Badge>
                    </td>
                    <td className="whitespace-nowrap text-muted">
                      {formatDate(user.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : dashboard ? (
          <EmptyState
            description="New candidate and recruiter accounts will be listed here."
            icon={Users}
            title="No signups yet"
          />
        ) : (
          <p className="p-5 text-body text-muted">Loading signups...</p>
        )}
      </Card>
    </div>
  );
}
