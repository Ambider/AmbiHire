import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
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
import CardHeader from '../../components/ui/CardHeader.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import PageHeader from '../../components/ui/PageHeader.jsx';
import StatCard from '../../components/ui/StatCard.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { getCandidateDashboard } from '../../services/candidate.js';
import { listJobs } from '../../services/jobs.js';

const statLabels = [
  ['applications', 'Applications', Briefcase, 'brand'],
  ['shortlisted', 'Shortlisted', CheckCircle, 'accent'],
  ['interviews', 'Interviews', Calendar, 'warning'],
  ['hired', 'Hired', Award, 'success'],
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

function companyInitials(name = '') {
  return (
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join('') || 'AH'
  );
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
      <PageHeader
        description="Keep track of your job search, applications and interviews in one place."
        eyebrow="Candidate workspace"
        title={`Welcome back, ${user.fullName || 'Candidate'}`}
      >
        <Button onClick={() => navigate('/candidate/jobs')} type="button">
          <Briefcase aria-hidden="true" size={16} />
          Browse jobs
        </Button>
      </PageHeader>

      {error && (
        <Card className="p-4 text-body text-status-danger-text" role="alert">
          {error}
        </Card>
      )}

      <section aria-label="Application statistics" className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {statLabels.map(([key, label, Icon, tone]) => (
          <StatCard
            hint={`${
              key === 'applications'
                ? 'Total submitted'
                : key === 'shortlisted'
                  ? 'Moved past screening'
                  : key === 'interviews'
                    ? 'Scheduled conversations'
                    : 'Offers accepted'
            }`}
            icon={Icon}
            key={key}
            label={label}
            tone={tone}
            value={dashboard ? dashboard.stats[key] : '—'}
          />
        ))}
      </section>

      <section aria-labelledby="recommended-jobs-title">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="font-display text-[16px] font-semibold text-ink" id="recommended-jobs-title">
            Recommended jobs
          </h2>
          <Link
            className="inline-flex items-center gap-1 text-[13px] font-semibold text-brand hover:text-brand-hover"
            to="/candidate/jobs"
          >
            View all
            <ArrowRight aria-hidden="true" size={14} />
          </Link>
        </div>
        {jobsError ? (
          <Card className="p-4 text-body text-status-danger-text" role="alert">
            {jobsError}
          </Card>
        ) : recommendedJobs === null ? (
          <Card className="p-5 text-body text-muted">Loading recommended jobs...</Card>
        ) : recommendedJobs.length ? (
          <div className="grid gap-4 sm:grid-cols-2">
            {recommendedJobs.map((job) => (
              <Link
                className="group flex flex-col rounded-xl border border-border bg-surface p-4 shadow-card transition-colors hover:border-brand/35"
                key={job.id}
                to={`/jobs/${job.id}`}
              >
                <div className="flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-tint font-display text-[12px] font-bold text-brand">
                    {companyInitials(job.companyName)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate font-display text-[14.5px] font-semibold text-ink transition-colors group-hover:text-brand">
                      {job.title}
                    </h3>
                    <p className="mt-0.5 truncate text-[12px] text-muted">{job.companyName}</p>
                  </div>
                  <ArrowRight
                    aria-hidden="true"
                    className="mt-1 shrink-0 text-faint transition-colors group-hover:text-brand"
                    size={16}
                  />
                </div>
                <div className="mt-3.5 flex flex-wrap gap-x-4 gap-y-2 text-[12px] text-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin aria-hidden="true" size={13} />
                    {job.location || 'Location not specified'}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Banknote aria-hidden="true" size={13} />
                    {job.salaryRange || 'Salary not listed'}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Clock3 aria-hidden="true" size={13} />
                    {job.experienceRequired || 'Experience not specified'}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <Card className="p-5 text-body text-muted">No open jobs right now.</Card>
        )}
      </section>

      <Card className="overflow-hidden">
        <CardHeader icon={Briefcase} title="Recent applications" />
        {dashboard?.recentApplications.length ? (
          <div className="overflow-x-auto">
            <table className="tbl">
              <thead>
                <tr>
                  <th>Job title</th>
                  <th className="hidden sm:table-cell">Company</th>
                  <th className="hidden md:table-cell">Applied</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {dashboard.recentApplications.map((application) => (
                  <tr key={application.id}>
                    <td className="min-w-0 font-medium text-ink">
                      {application.jobTitle || application.job?.title || 'Job'}
                      <span className="mt-0.5 block text-[11.5px] font-normal text-faint sm:hidden">
                        {application.companyName || application.job?.companyName || '—'}
                      </span>
                    </td>
                    <td className="hidden text-muted sm:table-cell">
                      {application.companyName ||
                        application.job?.companyName ||
                        '—'}
                    </td>
                    <td className="hidden whitespace-nowrap text-muted md:table-cell">
                      {formatDate(application.appliedAt || application.createdAt)}
                    </td>
                    <td>
                      <Badge>{application.status}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : dashboard ? (
          <EmptyState
            action={
              <Button onClick={() => navigate('/candidate/jobs')} type="button">
                Browse jobs
              </Button>
            }
            description="Applications you submit will show up here with their live status."
            icon={Briefcase}
            title="No applications yet"
          />
        ) : (
          <p className="p-5 text-body text-muted">Loading applications...</p>
        )}
      </Card>
    </div>
  );
}
