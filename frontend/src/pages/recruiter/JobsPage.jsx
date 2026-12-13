import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BriefcaseBusiness,
  MapPin,
  Pencil,
  Plus,
  Power,
  Users,
} from 'lucide-react';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import CardHeader from '../../components/ui/CardHeader.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import PageHeader from '../../components/ui/PageHeader.jsx';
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
    <div className="space-y-5">
      <PageHeader
        description="Your requisitions, their status and the candidates in each pipeline."
        eyebrow="Recruiter workspace"
        title="Manage jobs"
      >
        <Button to="/recruiter/jobs/new">
          <Plus aria-hidden="true" size={16} />
          Post a job
        </Button>
      </PageHeader>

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
            action={
              <Button to="/recruiter/jobs/new">
                <Plus aria-hidden="true" size={15} />
                Post your first job
              </Button>
            }
            description="Create a listing to start collecting applications from candidates."
            icon={BriefcaseBusiness}
            title="No jobs published yet"
          />
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <CardHeader
            description={`${jobs.length} ${jobs.length === 1 ? 'requisition' : 'requisitions'} on your desk`}
            icon={BriefcaseBusiness}
            title="Requisitions"
          />
          <div className="overflow-x-auto">
            <table className="tbl min-w-[640px]">
              <thead>
                <tr>
                  <th>Role</th>
                  <th className="hidden lg:table-cell">Location</th>
                  <th className="hidden lg:table-cell">Type</th>
                  <th>Applicants</th>
                  <th>Status</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {jobs.map((job) => (
                  <tr key={job.id}>
                    <td>
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-tint text-brand">
                          <BriefcaseBusiness aria-hidden="true" size={16} />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-ink">{job.title}</p>
                          <p className="mt-0.5 truncate text-[11.5px] text-faint">
                            {job.companyName || 'AmbiHire'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="hidden whitespace-nowrap text-muted lg:table-cell">
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin aria-hidden="true" size={13} className="text-faint" />
                        {job.location}
                      </span>
                    </td>
                    <td className="hidden whitespace-nowrap text-muted lg:table-cell">
                      {jobTypeLabels[job.jobType] || job.jobType}
                    </td>
                    <td>
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-secondary px-2.5 py-1 text-[11.5px] font-semibold text-ink">
                        <Users aria-hidden="true" size={12} />
                        {job.applicantsCount ?? job.applicantCount ?? 0}
                      </span>
                    </td>
                    <td>
                      <Badge dot>{job.status}</Badge>
                    </td>
                    <td>
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          aria-label={`Applicants for ${job.title}`}
                          className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-brand-tint px-2 text-[12px] font-semibold text-brand transition-colors hover:bg-brand/10 xl:px-2.5"
                          to={`/recruiter/jobs/${job.id}/applicants`}
                        >
                          <Users aria-hidden="true" size={13} />
                          <span>Applicants</span>
                        </Link>
                        <Link
                          aria-label={`Edit ${job.title}`}
                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-border text-muted transition-colors hover:bg-surface-secondary hover:text-ink"
                          to={`/recruiter/jobs/${job.id}/edit`}
                        >
                          <Pencil aria-hidden="true" size={14} />
                        </Link>
                        <button
                          aria-label={`${job.status === 'OPEN' ? 'Close' : 'Reopen'} ${job.title}`}
                          className="inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border border-border px-2 text-[12px] font-medium text-muted transition-colors hover:bg-surface-secondary hover:text-ink disabled:opacity-50 xl:px-2.5"
                          disabled={updatingId === String(job.id)}
                          onClick={() => toggleStatus(job)}
                          type="button"
                        >
                          <Power aria-hidden="true" size={13} />
                          <span className="hidden xl:inline">
                            {updatingId === String(job.id)
                              ? 'Saving...'
                              : job.status === 'OPEN'
                                ? 'Close'
                                : 'Reopen'}
                          </span>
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
