import { useEffect, useState } from 'react';
import { Briefcase, Power, Trash2 } from 'lucide-react';
import Badge from '../../components/ui/Badge.jsx';
import Card from '../../components/ui/Card.jsx';
import CardHeader from '../../components/ui/CardHeader.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import PageHeader from '../../components/ui/PageHeader.jsx';
import { deleteAdminJob, getAdminJobs, updateAdminJobStatus } from '../../services/admin.js';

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

export default function AdminJobsPage() {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState('');
  const [deletingId, setDeletingId] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    getAdminJobs()
      .then(setJobs)
      .catch((requestError) => {
        setError(requestError.message || 'Unable to load jobs.');
      })
      .finally(() => setLoading(false));
  }, []);

  async function toggleStatus(job) {
    const status = job.status === 'OPEN' ? 'CLOSED' : 'OPEN';
    setUpdatingId(String(job.id));
    setError('');
    try {
      await updateAdminJobStatus(String(job.id), status);
      setJobs((current) =>
        current.map((item) =>
          item.id === job.id ? { ...item, status } : item,
        ),
      );
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.message);
    } finally {
      setUpdatingId('');
    }
  }

  async function handleDelete(job) {
    if (!window.confirm(`Delete "${job.title}"? This cannot be undone.`)) {
      return;
    }

    setDeletingId(String(job.id));
    setError('');
    try {
      await deleteAdminJob(String(job.id));
      setJobs((current) => current.filter((item) => item.id !== job.id));
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.message);
    } finally {
      setDeletingId('');
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        description="Every job listing on the platform, with close/reopen and delete controls."
        eyebrow="Admin console"
        title="All jobs"
      />

      {error && (
        <Card className="p-4 text-body text-status-danger-text" role="alert">
          {error}
        </Card>
      )}

      {loading ? (
        <Card className="p-5 text-body text-muted">Loading jobs...</Card>
      ) : jobs.length === 0 ? (
        <Card>
          <EmptyState
            description="Job listings created by recruiters will appear here."
            icon={Briefcase}
            title="No jobs found"
          />
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <CardHeader
            description={`${jobs.length} ${jobs.length === 1 ? 'listing' : 'listings'} platform-wide`}
            icon={Briefcase}
            title="Listings"
          />
          <div className="overflow-x-auto">
            <table className="tbl min-w-[620px]">
              <thead>
                <tr>
                  <th>Job title</th>
                  <th>Company</th>
                  <th className="hidden lg:table-cell">Recruiter</th>
                  <th>Status</th>
                  <th className="hidden lg:table-cell">Posted</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {jobs.map((job) => (
                  <tr key={job.id}>
                    <td>
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-tint text-brand">
                          <Briefcase aria-hidden="true" size={15} />
                        </span>
                        <span className="font-semibold text-ink">{job.title}</span>
                      </div>
                    </td>
                    <td className="text-muted">{job.companyName}</td>
                    <td className="hidden text-muted lg:table-cell">
                      {job.recruiterName || job.recruiter?.fullName || 'Hiring Team'}
                    </td>
                    <td>
                      <Badge dot>{job.status}</Badge>
                    </td>
                    <td className="hidden whitespace-nowrap text-muted lg:table-cell">{formatDate(job.createdAt)}</td>
                    <td>
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg border border-border px-2.5 text-[12px] font-medium text-ink transition-colors hover:bg-surface-secondary disabled:opacity-50"
                          disabled={updatingId === String(job.id)}
                          onClick={() => toggleStatus(job)}
                          type="button"
                        >
                          <Power aria-hidden="true" size={13} />
                          {updatingId === String(job.id)
                            ? 'Saving...'
                            : job.status === 'OPEN'
                              ? 'Close'
                              : 'Reopen'}
                        </button>
                        <button
                          className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg border border-border px-2.5 text-[12px] font-medium text-muted transition-colors hover:border-status-danger-bg hover:bg-status-danger-bg hover:text-status-danger-text disabled:opacity-50"
                          disabled={deletingId === String(job.id)}
                          onClick={() => handleDelete(job)}
                          type="button"
                        >
                          <Trash2 aria-hidden="true" size={13} />
                          {deletingId === String(job.id) ? 'Deleting...' : 'Delete'}
                        </button>
                      </div>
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
