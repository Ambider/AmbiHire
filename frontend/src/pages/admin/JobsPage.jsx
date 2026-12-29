import { useEffect, useState } from 'react';
import Badge from '../../components/ui/Badge.jsx';
import Card from '../../components/ui/Card.jsx';
import {
  deleteAdminJob,
  getAdminJobs,
  updateAdminJobStatus,
} from '../../services/admin.js';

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
    <div>
      <header className="mb-5">
        <h1 className="text-2xl font-semibold">All Jobs</h1>
        <p className="mt-1 text-sm text-muted">
          Review job listings across the platform.
        </p>
      </header>

      {error && (
        <Card className="mb-4 p-4 text-sm text-[#9E2105]" role="alert">
          {error}
        </Card>
      )}
      {loading ? (
        <Card className="p-5 text-sm text-muted">Loading jobs...</Card>
      ) : jobs.length === 0 ? (
        <Card className="p-6 text-sm text-muted">No jobs found.</Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="bg-white text-xs uppercase text-muted">
                <tr>
                  <th className="px-5 py-3 font-medium">Job Title</th>
                  <th className="px-5 py-3 font-medium">Company</th>
                  <th className="px-5 py-3 font-medium">Recruiter</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Posted Date</th>
                  <th className="px-5 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {jobs.map((job) => (
                  <tr key={job.id}>
                    <td className="px-5 py-4 font-medium text-ink">{job.title}</td>
                    <td className="px-5 py-4 text-muted">{job.companyName}</td>
                    <td className="px-5 py-4 text-muted">
                      {job.recruiterName ||
                        job.recruiter?.fullName ||
                        'Hiring Team'}
                    </td>
                    <td className="px-5 py-4">
                      <Badge>{job.status}</Badge>
                    </td>
                    <td className="px-5 py-4 text-muted">
                      {formatDate(job.createdAt)}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3 whitespace-nowrap">
                        <button
                          className="font-medium text-primary hover:text-primary-hover disabled:text-[#91867F] disabled:opacity-100"
                          disabled={updatingId === String(job.id)}
                          onClick={() => toggleStatus(job)}
                          type="button"
                        >
                          {updatingId === String(job.id)
                            ? 'Saving...'
                            : job.status === 'OPEN'
                              ? 'Close'
                              : 'Reopen'}
                        </button>
                        <button
                          className="font-medium text-muted hover:text-primary disabled:text-[#91867F] disabled:opacity-100"
                          disabled={deletingId === String(job.id)}
                          onClick={() => handleDelete(job)}
                          type="button"
                        >
                          {deletingId === String(job.id)
                            ? 'Deleting...'
                            : 'Delete'}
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
