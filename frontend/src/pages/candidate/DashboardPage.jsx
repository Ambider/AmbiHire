import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Award,
  Banknote,
  Briefcase,
  Calendar,
  CheckCircle,
  Clock3,
  MapPin,
} from 'lucide-react';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { getCandidateDashboard } from '../../services/candidate.js';
import { listJobs } from '../../services/jobs.js';

const statLabels = [
  ['applications', 'Applications', Briefcase],
  ['shortlisted', 'Shortlisted', CheckCircle],
  ['interviews', 'Interviews', Calendar],
  ['hired', 'Hired', Award],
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

export default function CandidateDashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [dashboard, setDashboard] = useState(null);
  const [recommendedJobs, setRecommendedJobs] = useState(null);
  const [error, setError] = useState('');
  const [jobsError, setJobsError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    getCandidateDashboard(user.id, controller.signal)
      .then(setDashboard)
      .catch((requestError) => {
        if (!controller.signal.aborted) {
          setError(requestError.message || 'Unable to load your dashboard.');
        }
      });
    listJobs({ signal: controller.signal })
      .then((jobs) =>
        setRecommendedJobs(
          [...jobs]
            .sort(
              (a, b) =>
                new Date(b.createdAt || 0).getTime() -
                new Date(a.createdAt || 0).getTime(),
            )
            .slice(0, 4),
        ),
      )
      .catch((requestError) => {
        if (!controller.signal.aborted) {
          setJobsError(requestError.message || 'Unable to load recommended jobs.');
        }
      });

    return () => controller.abort();
  }, [user.id]);

  return (
    <div className="space-y-6">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold">
            Welcome, {user.fullName || 'Candidate'}
          </h1>
          <p className="mt-1 text-sm text-muted">
            Keep track of your job search and applications.
          </p>
        </div>
        <Button
          className="self-start sm:self-auto"
          onClick={() => navigate('/candidate/jobs')}
          type="button"
        >
          Browse Jobs
        </Button>
      </header>

      {error && (
        <Card className="!border-[#E2E8F0] p-4 text-sm text-red-700" role="alert">
          {error}
        </Card>
      )}

      <section aria-label="Application statistics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statLabels.map(([key, label, Icon]) => (
          <Card
            className="flex items-start justify-between gap-4 !border-[#E2E8F0] p-5 transition hover:!border-[#005A9C]/40"
            key={key}
          >
            <div>
              <p className="text-sm text-muted">{label}</p>
              <p className="mt-3 text-[28px] font-bold leading-none text-ink">
                {dashboard ? dashboard.stats[key] : '—'}
              </p>
            </div>
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#EBF3F9] text-primary">
              <Icon aria-hidden="true" size={20} />
            </span>
          </Card>
        ))}
      </section>

      <section aria-labelledby="recommended-jobs-title">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold" id="recommended-jobs-title">
            Recommended Jobs
          </h2>
          <Link
            className="text-sm font-medium text-primary hover:text-primary-hover"
            to="/candidate/jobs"
          >
            View All
          </Link>
        </div>
        {jobsError ? (
          <Card className="!border-[#E2E8F0] p-4 text-sm text-red-700" role="alert">
            {jobsError}
          </Card>
        ) : recommendedJobs === null ? (
          <Card className="!border-[#E2E8F0] p-5 text-sm text-muted">Loading recommended jobs...</Card>
        ) : recommendedJobs.length ? (
          <div className="grid gap-4 sm:grid-cols-2">
            {recommendedJobs.map((job) => (
              <Link
                className="block rounded-lg border border-[#E2E8F0] bg-white p-4 transition hover:border-[#005A9C]/40"
                key={job.id}
                to={`/jobs/${job.id}`}
              >
                <h3 className="font-semibold text-ink transition-colors hover:text-primary">
                  {job.title}
                </h3>
                <p className="mt-1 text-sm text-muted">{job.companyName}</p>
                <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm text-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin aria-hidden="true" size={15} />
                    {job.location || 'Location not specified'}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Banknote aria-hidden="true" size={15} />
                    {job.salaryRange || 'Salary not listed'}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Clock3 aria-hidden="true" size={15} />
                    {job.experienceRequired || 'Experience not specified'}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <Card className="!border-[#E2E8F0] p-5 text-sm text-muted">No open jobs right now.</Card>
        )}
      </section>

      <Card className="!border-[#E2E8F0] overflow-hidden">
        <div className="border-b border-border px-5 py-4">
          <h2 className="font-semibold">Recent Applications</h2>
        </div>
        {dashboard?.recentApplications.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-muted">
                <tr>
                  <th className="px-5 py-3 font-medium">Job Title</th>
                  <th className="px-5 py-3 font-medium">Company</th>
                  <th className="px-5 py-3 font-medium">Applied Date</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {dashboard.recentApplications.map((application) => (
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
        ) : dashboard ? (
          <div className="flex flex-col items-center px-5 py-8 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#EBF3F9] text-primary">
              <Briefcase aria-hidden="true" size={21} />
            </span>
            <p className="mt-3 text-sm font-medium text-ink">No applications yet</p>
            <Button
              className="mt-4"
              onClick={() => navigate('/candidate/jobs')}
              type="button"
            >
              Browse Jobs
            </Button>
          </div>
        ) : (
          <p className="p-5 text-sm text-muted">Loading applications...</p>
        )}
      </Card>
    </div>
  );
}
