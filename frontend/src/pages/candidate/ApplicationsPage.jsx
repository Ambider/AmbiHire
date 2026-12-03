import { useEffect, useMemo, useState } from 'react';
import Badge from '../../components/ui/Badge.jsx';
import Card from '../../components/ui/Card.jsx';
import Input from '../../components/ui/Input.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { getMyApplications } from '../../services/applications.js';

const statuses = [
  ['ALL', 'All'],
  ['APPLIED', 'Applied'],
  ['SHORTLISTED', 'Shortlisted'],
  ['INTERVIEW', 'Interview'],
  ['HIRED', 'Hired'],
  ['REJECTED', 'Rejected'],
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

export default function CandidateApplicationsPage() {
  const { user } = useAuth();
  const [applications, setApplications] = useState([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    getMyApplications(user.id, controller.signal)
      .then(setApplications)
      .catch((requestError) => {
        if (!controller.signal.aborted) {
          setError(requestError.message || 'Unable to load your applications.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [user.id]);

  const filteredApplications = useMemo(() => {
    const term = search.trim().toLowerCase();
    return applications.filter((application) => {
      const title = application.jobTitle || application.job?.title || '';
      const company =
        application.companyName || application.job?.companyName || '';
      const matchesSearch =
        !term || `${title} ${company}`.toLowerCase().includes(term);
      const matchesStatus =
        status === 'ALL' || application.status === status;
      return matchesSearch && matchesStatus;
    });
  }, [applications, search, status]);

  return (
    <div>
      <header className="mb-5">
        <h1 className="text-2xl font-semibold">My Applications</h1>
        <p className="mt-1 text-sm text-muted">
          Review the jobs you have applied to and their current status.
        </p>
      </header>

      <Card className="mb-5 p-4">
        <Input
          aria-label="Search by job title or company"
          id="application-search"
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search by job title or company"
          value={search}
        />
        <div className="mt-4 flex flex-wrap gap-2" aria-label="Filter by status">
          {statuses.map(([value, label]) => (
            <button
              aria-pressed={status === value}
              className={`rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
                status === value
                  ? 'border-primary bg-primary text-white'
                  : 'border-border bg-white text-muted hover:border-primary hover:text-primary'
              }`}
              key={value}
              onClick={() => setStatus(value)}
              type="button"
            >
              {label}
            </button>
          ))}
        </div>
      </Card>

      {error && (
        <Card className="p-5 text-sm text-red-700" role="alert">
          {error}
        </Card>
      )}
      {!error && loading && (
        <Card className="p-5 text-sm text-muted">Loading applications...</Card>
      )}
      {!error && !loading && filteredApplications.length === 0 && (
        <Card className="p-6 text-sm text-muted">
          {applications.length
            ? 'No applications match your search or status filter.'
            : 'You have not applied to any jobs yet.'}
        </Card>
      )}
      {!error && !loading && filteredApplications.length > 0 && (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="bg-white text-xs uppercase text-muted">
                <tr>
                  <th className="px-5 py-3 font-medium">Job Title</th>
                  <th className="px-5 py-3 font-medium">Company</th>
                  <th className="px-5 py-3 font-medium">Location</th>
                  <th className="px-5 py-3 font-medium">Applied Date</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredApplications.map((application) => (
                  <tr key={application.id}>
                    <td className="px-5 py-4 font-medium text-ink">
                      {application.jobTitle || application.job?.title || 'Job'}
                    </td>
                    <td className="px-5 py-4 text-muted">
                      {application.companyName ||
                        application.job?.companyName ||
                        '—'}
                    </td>
                    <td className="px-5 py-4 text-muted">
                      {application.location || application.job?.location || '—'}
                    </td>
                    <td className="px-5 py-4 text-muted">
                      {formatDate(application.appliedAt || application.createdAt)}
                    </td>
                    <td className="px-5 py-4">
                      <Badge>{application.status}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
