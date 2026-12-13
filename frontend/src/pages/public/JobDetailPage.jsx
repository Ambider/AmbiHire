import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BriefcaseBusiness,
  Building2,
  CalendarClock,
  CheckCircle2,
  MapPin,
  Wallet,
} from 'lucide-react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useNotifications } from '../../context/NotificationContext.jsx';
import { applyToJob } from '../../services/applications.js';
import { getJobById } from '../../services/jobs.js';

const jobTypeLabels = {
  FULL_TIME: 'Full-time',
  PART_TIME: 'Part-time',
  INTERNSHIP: 'Internship',
  REMOTE: 'Remote',
};

function getSkills(job) {
  if (Array.isArray(job.skillsRequired)) return job.skillsRequired;
  return (job.skillsRequired || '')
    .split(/[,\n]/)
    .map((skill) => skill.trim())
    .filter(Boolean);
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

export default function JobDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { addNotification } = useNotifications();
  const location = useLocation();
  const navigate = useNavigate();
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [applicationError, setApplicationError] = useState('');
  const [applied, setApplied] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setJob(null);

    getJobById(id)
      .then((result) => {
        if (active) setJob(result);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || 'Unable to load this job.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  async function handleApply() {
    if (!user) {
      navigate('/login', { state: { from: location } });
      return;
    }
    if (user.role !== 'CANDIDATE') {
      setApplicationError('Only candidate accounts can apply to jobs.');
      return;
    }

    setSubmitting(true);
    setApplicationError('');
    try {
      await applyToJob(job.id, user.id, job);
      addNotification({
        title: 'Application submitted',
        message: `Your application for ${job.title} at ${job.companyName} was submitted.`,
        type: 'APPLICATION',
        link: '/candidate/applications',
      });
      if (job.recruiterId) {
        addNotification(
          {
            title: 'New applicant received',
            message: `A candidate applied for ${job.title}.`,
            type: 'APPLICATION',
            link: `/recruiter/jobs/${job.id}/applicants`,
          },
          job.recruiterId,
          'RECRUITER',
        );
      }
      setApplied(true);
    } catch (requestError) {
      setApplicationError(
        requestError.response?.data?.message ||
          requestError.message ||
          'Unable to submit your application.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  const applyLabel = applied
    ? 'Application submitted'
    : submitting
      ? 'Applying...'
      : 'Apply now';

  return (
    <div className="mx-auto max-w-5xl">
      <Link
        className="mb-4 inline-flex items-center gap-1.5 text-[13px] font-medium text-muted transition-colors hover:text-brand"
        to="/jobs"
      >
        <ArrowLeft aria-hidden="true" size={15} />
        Back to jobs
      </Link>

      {loading && <Card className="p-6 text-body text-muted">Loading job details...</Card>}
      {!loading && error && (
        <Card className="p-6 text-body text-status-danger-text" role="alert">
          {error}
        </Card>
      )}

      {!loading && job && (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="min-w-0 space-y-5">
            <Card className="p-5 sm:p-6">
              <div className="flex flex-col gap-5">
                <div className="flex items-start gap-4">
                  <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-brand-tint font-display text-[16px] font-bold text-brand">
                    {companyInitials(job.companyName)}
                  </span>
                  <div className="min-w-0">
                    <h1 className="font-display text-[24px] font-bold leading-tight tracking-tight text-ink sm:text-[28px]">
                      {job.title}
                    </h1>
                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13px] text-muted">
                      <span className="inline-flex items-center gap-1.5">
                        <Building2 aria-hidden="true" size={15} />
                        {job.companyName}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin aria-hidden="true" size={15} />
                        {job.location}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {job.status && job.status !== 'OPEN' ? (
                    <Badge tone="neutral" dot>
                      No longer accepting applications
                    </Badge>
                  ) : (
                    <Badge tone="accent" dot>
                      Accepting applications
                    </Badge>
                  )}
                  {job.jobType && <Badge tone="brand">{jobTypeLabels[job.jobType] || job.jobType}</Badge>}
                  {job.experienceRequired && <Badge tone="neutral">{job.experienceRequired}</Badge>}
                </div>

                <div className="flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-small text-faint">
                    {applied
                      ? 'Your application is on its way to the hiring team.'
                      : user && user.role !== 'CANDIDATE'
                        ? 'Sign in with a candidate account to apply.'
                        : 'One profile, one click — no cover letter required.'}
                  </p>
                  <Button
                    className="w-full sm:w-auto"
                    disabled={applied || submitting}
                    onClick={handleApply}
                    type="button"
                  >
                    {applied ? (
                      <CheckCircle2 aria-hidden="true" size={16} />
                    ) : (
                      <BriefcaseBusiness aria-hidden="true" size={16} />
                    )}
                    {applyLabel}
                  </Button>
                </div>
                {applicationError && (
                  <p className="text-body text-status-danger-text" role="alert">
                    {applicationError}
                  </p>
                )}
              </div>
            </Card>

            <Card className="p-5 sm:p-6">
              <h2 className="font-display text-[16px] font-semibold text-ink">About the role</h2>
              <p className="mt-3 whitespace-pre-line text-body leading-6 text-muted">
                {job.description}
              </p>
            </Card>

            <Card className="p-5 sm:p-6">
              <h2 className="font-display text-[16px] font-semibold text-ink">
                Required skills
              </h2>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {getSkills(job).length ? (
                  getSkills(job).map((skill) => (
                    <span
                      className="rounded-md border border-border bg-surface px-2.5 py-1 text-[12px] font-medium text-muted"
                      key={skill}
                    >
                      {skill}
                    </span>
                  ))
                ) : (
                  <p className="text-body text-muted">No specific skills listed.</p>
                )}
              </div>
            </Card>
          </div>

          <aside className="space-y-4 lg:sticky lg:top-24">
            <Card>
              <div className="border-b border-border px-5 py-3.5">
                <h2 className="font-display text-[15px] font-semibold text-ink">Role snapshot</h2>
              </div>
              <dl className="divide-y divide-border">
                {[
                  {
                    label: 'Salary range',
                    value: job.salaryRange || 'Not specified',
                    icon: Wallet,
                  },
                  {
                    label: 'Job type',
                    value: jobTypeLabels[job.jobType] || job.jobType || 'Not specified',
                    icon: BriefcaseBusiness,
                  },
                  {
                    label: 'Experience',
                    value: job.experienceRequired || 'Not specified',
                    icon: CalendarClock,
                  },
                  {
                    label: 'Location',
                    value: job.location || 'Not specified',
                    icon: MapPin,
                  },
                ].map(({ label, value, icon: Icon }) => (
                  <div className="flex items-start gap-3 px-5 py-3.5" key={label}>
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface-secondary text-muted">
                      <Icon aria-hidden="true" size={15} />
                    </span>
                    <div className="min-w-0">
                      <dt className="text-[11px] font-semibold uppercase tracking-[0.07em] text-faint">
                        {label}
                      </dt>
                      <dd className="mt-0.5 text-[13px] font-medium text-ink">{value}</dd>
                    </div>
                  </div>
                ))}
              </dl>
            </Card>
          </aside>
        </div>
      )}
    </div>
  );
}
