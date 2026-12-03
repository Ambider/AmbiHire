import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Badge from '../../components/ui/Badge.jsx';
import Card from '../../components/ui/Card.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { getRecruiterJobs, updateJobStatus } from '../../services/jobs.js';

const jobTypeLabels = {
  FULL_TIME: 'Full-time',
  PART_TIME: 'Part-time',
  INTERNSHIP: 'Internship',
  REMOTE: 'Remote',
};

export default function RecruiterJobsPage() {
  const { user } = useAuth();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    getRecruiterJobs(user.id)
      .then(setJobs)
      .catch((requestError) => {
        setError(requestError.message || 'Unable to load your jobs.');
      })
      .finally(() => setLoading(false));
  }, [user.id]);

  async function toggleStatus(job) {
    const nextStatus = job.status === 'OPEN' ? 'CLOSED' : 'OPEN';
    setUpdatingId(String(job.id));
    setError('');
    try {
      await updateJobStatus(String(job.id), nextStatus, user.id);
      setJobs((current) =>
        current.map((item) =>
          item.id === job.id ? { ...item, status: nextStatus } : item,
        ),
      );
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.message);
    } finally {
      setUpdatingId('');
    }
  }

  return (
    <div>
      <header className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold">Manage Jobs</h1>
          <p className="mt-1 text-sm text-muted">
            View and manage your job listings.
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
        <Card className="mb-4 p-4 text-sm text-red-700" role="alert">
          {error}
        </Card>
      )}
      {loading ? (
        <Card className="p-5 text-sm text-muted">Loading jobs...</Card>
      ) : jobs.length === 0 ? (
        <Card className="p-6 text-sm text-muted">
          You have not posted any jobs yet. Use “Post a Job” to create your first listing.
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="bg-white text-xs uppercase text-muted">
                <tr>
                  <th className="px-5 py-3 font-medium">Job Title</th>
                  <th className="px-5 py-3 font-medium">Location</th>
                  <th className="px-5 py-3 font-medium">Type</th>
                  <th className="px-5 py-3 font-medium">Applicants</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {jobs.map((job) => (
                  <tr key={job.id}>
                    <td className="px-5 py-4 font-medium text-ink">{job.title}</td>
                    <td className="px-5 py-4 text-muted">{job.location}</td>
                    <td className="px-5 py-4 text-muted">
                      {jobTypeLabels[job.jobType] || job.jobType}
                    </td>
                    <td className="px-5 py-4 text-muted">
                      {job.applicantsCount ?? job.applicantCount ?? 0}
                    </td>
                    <td className="px-5 py-4">
                      <Badge>{job.status}</Badge>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3 whitespace-nowrap">
                        <Link
                          className="font-medium text-primary hover:text-primary-hover"
                          to={`/recruiter/jobs/${job.id}/applicants`}
                        >
                          View Applicants
                        </Link>
                        <Link
                          className="font-medium text-primary hover:text-primary-hover"
                          to={`/recruiter/jobs/${job.id}/edit`}
                        >
                          Edit
                        </Link>
                        <button
                          className="text-sm font-medium text-muted hover:text-primary disabled:opacity-50"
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
