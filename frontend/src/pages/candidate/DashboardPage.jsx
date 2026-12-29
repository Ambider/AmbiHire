import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  Banknote,
  Bell,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  CheckCircle,
  Clock3,
  FileText,
  MapPin,
  UserRound,
} from 'lucide-react';
import ApplicationStatusBadge from '../../components/ui/ApplicationStatusBadge.jsx';
import Card from '../../components/ui/Card.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useNotifications } from '../../context/NotificationContext.jsx';
import {
  getCandidateDashboard,
  getCandidateProfile,
} from '../../services/candidate.js';
import { listJobs } from '../../services/jobs.js';

const statLabels = [
  {
    key: 'applications',
    label: 'Total applications',
    icon: BriefcaseBusiness,
    iconClass: 'bg-[#FDF1E8] text-[#CC4E0B]',
    accentClass: 'from-[#CC4E0B] to-[#CC4E0B]',
  },
  {
    key: 'shortlisted',
    label: 'Shortlisted',
    icon: CheckCircle,
    iconClass: 'bg-[#FDF1E8] text-[#CC4E0B]',
    accentClass: 'from-[#CC4E0B] to-[#CC4E0B]',
  },
  {
    key: 'interviews',
    label: 'Interviews',
    icon: CalendarDays,
    iconClass: 'bg-[#FDF1E8] text-[#CC4E0B]',
    accentClass: 'from-[#CC4E0B] to-[#CC4E0B]',
  },
  {
    key: 'hired',
    label: 'Hired',
    icon: Award,
    iconClass: 'bg-[#FDF1E8] text-[#CC4E0B]',
    accentClass: 'from-[#CC4E0B] to-[#CC4E0B]',
  },
];

const profileCompletionChecks = [
  (profile) => Boolean(profile.fullName?.trim()),
  (profile) => Boolean(profile.designation?.trim()),
  (profile) => Boolean(profile.location?.trim()),
  (profile) => Boolean(profile.phone?.trim()),
  (profile) => Boolean(profile.summary?.trim()),
  (profile) =>
    Array.isArray(profile.skills)
      ? profile.skills.some((skill) => String(skill).trim())
      : Boolean(profile.skills?.trim()),
  (profile) => {
    const educationDetails = Object.values(profile.educationDetails || {});
    return (
      educationDetails.some(
        (details) =>
          details &&
          Object.values(details).some((value) => String(value || '').trim()),
      ) || Boolean(profile.education?.trim())
    );
  },
];

const jobTypeLabels = {
  FULL_TIME: 'Full-time',
  PART_TIME: 'Part-time',
  INTERNSHIP: 'Internship',
  REMOTE: 'Remote',
};

const quickActions = [
  {
    title: 'Browse jobs',
    description: 'Explore open opportunities',
    to: '/candidate/jobs',
    icon: BriefcaseBusiness,
    iconClass: 'bg-[#FDF1E8] text-[#CC4E0B]',
  },
  {
    title: 'Update profile',
    description: 'Keep your details current',
    to: '/candidate/profile',
    icon: UserRound,
    iconClass: 'bg-[#FDF1E8] text-[#CC4E0B]',
  },
  {
    title: 'Upload resume',
    description: 'Manage your latest resume',
    to: '/candidate/resume',
    icon: FileText,
    iconClass: 'bg-[#FDF1E8] text-[#CC4E0B]',
  },
  {
    title: 'View applications',
    description: 'Follow your application progress',
    to: '/candidate/applications',
    icon: CheckCircle,
    iconClass: 'bg-[#FDF1E8] text-[#CC4E0B]',
  },
];

function usePrefersReducedMotion() {
  const [reducedMotion, setReducedMotion] = useState(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
  );

  useEffect(() => {
    if (!window.matchMedia) return undefined;
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = () => setReducedMotion(mediaQuery.matches);

    handleChange();
    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener('change', handleChange);
      return () => mediaQuery.removeEventListener('change', handleChange);
    }

    mediaQuery.addListener(handleChange);
    return () => mediaQuery.removeListener(handleChange);
  }, []);

  return reducedMotion;
}

function AnimatedCount({ value, reducedMotion }) {
  const target = Number(value);
  const [hasEntered, setHasEntered] = useState(false);
  const [count, setCount] = useState(0);
  const elementRef = useRef(null);

  useEffect(() => {
    const element = elementRef.current;
    if (!element) return undefined;
    if (reducedMotion || typeof IntersectionObserver === 'undefined') {
      setHasEntered(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setHasEntered(true);
          observer.disconnect();
        }
      },
      { threshold: 0.35 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [reducedMotion]);

  useEffect(() => {
    if (!hasEntered || !Number.isFinite(target)) return undefined;
    if (reducedMotion || target === 0) {
      setCount(target);
      return undefined;
    }

    const startedAt = performance.now();
    const duration = 850;
    let frameId;
    const animate = (now) => {
      const progress = Math.min((now - startedAt) / duration, 1);
      const easedProgress = 1 - (1 - progress) ** 3;
      setCount(Math.round(target * easedProgress));
      if (progress < 1) frameId = requestAnimationFrame(animate);
    };

    frameId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frameId);
  }, [hasEntered, reducedMotion, target]);

  return <span ref={elementRef}>{Number.isFinite(target) ? count : '—'}</span>;
}

function getProfileCompletion(profile) {
  if (!profile) return null;

  const completed = profileCompletionChecks.filter((check) =>
    check(profile),
  ).length;
  return {
    completed,
    total: profileCompletionChecks.length,
    percentage: Math.round(
      (completed / profileCompletionChecks.length) * 100,
    ),
  };
}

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

function formatJobType(value) {
  if (!value) return '';
  const normalized = String(value).trim().toUpperCase().replace(/[\s-]+/g, '_');
  if (jobTypeLabels[normalized]) return jobTypeLabels[normalized];
  return String(value)
    .trim()
    .replace(/[_-]+/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function getCompanyInitials(name) {
  return (
    String(name || '')
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join('') || ''
  );
}

function getNotificationIcon(type) {
  if (type === 'APPLICATION') return BriefcaseBusiness;
  if (type === 'INTERVIEW') return CalendarDays;
  return Bell;
}

function DashboardSectionHeading({
  eyebrow,
  title,
  description,
  action,
  id,
}) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div>
        {eyebrow && (
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#CC4E0B]">
            {eyebrow}
          </p>
        )}
        <h2
          className="mt-1 text-lg font-semibold tracking-tight text-[#26211E]"
          id={id}
        >
          {title}
        </h2>
        {description && (
          <p className="mt-1 text-sm leading-5 text-[#665C56]">{description}</p>
        )}
      </div>
      {action}
    </div>
  );
}

export default function CandidateDashboardPage() {
  const { user } = useAuth();
  const { notifications, markAsRead } = useNotifications();
  const reducedMotion = usePrefersReducedMotion();
  const [dashboard, setDashboard] = useState(null);
  const [latestJobs, setLatestJobs] = useState(null);
  const [profile, setProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileError, setProfileError] = useState('');
  const [error, setError] = useState('');
  const [jobsError, setJobsError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    getCandidateDashboard(user.id, controller.signal)
      .then(setDashboard)
      .catch((requestError) => {
        if (!controller.signal.aborted) {
          setError(requestError.message || 'Unable to load your dashboard.');
        }
      });
    listJobs({ signal: controller.signal })
      .then((jobs) =>
        setLatestJobs(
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
          setJobsError(
            requestError.message || 'Unable to load the latest opportunities.',
          );
        }
      });
    getCandidateProfile(user)
      .then((result) => {
        if (active) setProfile(result);
      })
      .catch((requestError) => {
        if (active) {
          setProfileError(
            requestError.message || 'Unable to load your profile details.',
          );
        }
      })
      .finally(() => {
        if (active) setProfileLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [user]);

  const profileCompletion = getProfileCompletion(profile);
  const recentNotifications = useMemo(
    () =>
      [...notifications]
        .sort(
          (a, b) =>
            new Date(b.createdAt || 0).getTime() -
            new Date(a.createdAt || 0).getTime(),
        )
        .slice(0, 4),
    [notifications],
  );

  return (
    <div className="candidate-dashboard-page min-w-0 space-y-8 sm:space-y-9">
      <section className="candidate-dashboard-entrance candidate-dashboard-hero relative isolate overflow-hidden rounded-[28px] border border-[#FAF7F4]/10 bg-[#26211E] px-5 py-7 text-white shadow-[0_20px_48px_rgba(38,33,30,0.16)] sm:px-8 sm:py-9 lg:px-10 lg:py-10">
        <div aria-hidden="true" className="dashboard-hero-grid pointer-events-none absolute inset-0" />
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 top-1/2 hidden h-[320px] w-[320px] -translate-y-1/2 lg:block"
          fill="none"
          viewBox="0 0 320 320"
        >
          <path
            d="M96 48H272V224M56 88H232V264M16 128H192V304"
            stroke="#FAF7F4"
            strokeOpacity="0.09"
            strokeWidth="1"
          />
          <path d="M272 48v18" stroke="#CC4E0B" strokeWidth="1.2" />
        </svg>
        <div className="relative z-10 grid items-center gap-6">
          <div className="max-w-3xl">
            <p className="text-sm font-medium text-white/75">
              Welcome back, {user.fullName || 'Candidate'}
            </p>
            <p className="mt-4 max-w-2xl text-sm leading-6 text-white/75 sm:text-base sm:leading-7">
              Discover opportunities, track your applications and take the next
              step in your career.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Link
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#CC4E0B] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(38,33,30,0.18)] transition duration-200 hover:-translate-y-0.5 hover:bg-[#A93E06] active:translate-y-0 active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                to="/candidate/jobs"
              >
                Browse Jobs
                <ArrowRight aria-hidden="true" size={17} />
              </Link>
              <Link
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/5 px-5 py-2.5 text-sm font-semibold text-white transition duration-200 hover:-translate-y-0.5 hover:bg-white/15 active:translate-y-0 active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                to="/candidate/profile"
              >
                Complete Profile
                <ArrowUpRight aria-hidden="true" size={16} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {error && (
        <Card
          className="!rounded-2xl !border-[#F2C5A7] bg-[#FCEEEB] p-4 text-sm text-[#9E2105] shadow-sm"
          id="candidate-dashboard-error"
          role="alert"
        >
          {error}
        </Card>
      )}

      <section
        aria-busy={!dashboard}
        aria-label="Application statistics"
        className="grid gap-4 min-[420px]:grid-cols-2 xl:grid-cols-4"
      >
        {statLabels.map(({ key, label, icon: Icon, iconClass, accentClass }, index) => (
          <Card
            className="candidate-dashboard-entrance candidate-dashboard-card group relative isolate overflow-hidden !rounded-2xl !border-[#E8E2DC] p-5 shadow-[0_5px_20px_rgba(38,33,30,0.045)]"
            key={key}
            style={{ animationDelay: `${90 + index * 75}ms` }}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-[#665C56]">{label}</p>
                <p className="mt-4 text-4xl font-semibold leading-none tracking-[-0.04em] text-[#26211E]">
                  {dashboard &&
                  typeof dashboard.stats?.[key] === 'number' &&
                  Number.isFinite(dashboard.stats[key]) ? (
                    <AnimatedCount
                      reducedMotion={reducedMotion}
                      value={dashboard.stats[key]}
                    />
                  ) : dashboard ? (
                    '—'
                  ) : (
                    <span aria-hidden="true" className="text-[#91867F]">
                      —
                    </span>
                  )}
                </p>
              </div>
              <span
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${iconClass} transition-transform duration-200 group-hover:scale-105`}
              >
                <Icon aria-hidden="true" size={21} />
              </span>
            </div>
            <div className="mt-5 flex items-center gap-2 text-xs text-[#665C56]">
              <span
                aria-hidden="true"
                className={`h-1.5 w-10 rounded-full bg-gradient-to-r ${accentClass}`}
              />
              Candidate overview
            </div>
          </Card>
        ))}
      </section>

      <section aria-labelledby="quick-actions-title">
        <DashboardSectionHeading
          description="Pick up where you left off."
          id="quick-actions-title"
          title="Quick actions"
        />
        <div className="grid gap-3 min-[480px]:grid-cols-2 xl:grid-cols-4">
          {quickActions.map(({ title, description, to, icon: Icon, iconClass }, index) => (
            <Link
              className="candidate-dashboard-entrance candidate-dashboard-card group flex min-h-[112px] min-w-0 items-center gap-3 rounded-2xl border border-[#E8E2DC] bg-white p-4 shadow-[0_4px_16px_rgba(38,33,30,0.035)] transition duration-200 hover:border-[#E8E2DC] hover:shadow-[0_12px_26px_rgba(38,33,30,0.075)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F2C5A7]"
              key={to}
              style={{ animationDelay: `${170 + index * 55}ms` }}
              to={to}
            >
              <span
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${iconClass}`}
              >
                <Icon aria-hidden="true" size={19} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-[#26211E]">
                  {title}
                </span>
                <span className="mt-1 block text-xs leading-5 text-[#665C56]">
                  {description}
                </span>
              </span>
              <ArrowRight
                aria-hidden="true"
                className="shrink-0 text-[#91867F] transition-transform group-hover:translate-x-0.5 group-hover:text-[#A93E06]"
                size={16}
              />
            </Link>
          ))}
        </div>
      </section>

      <section
        aria-labelledby="profile-completion-title"
        className="candidate-dashboard-entrance"
        style={{ animationDelay: '260ms' }}
      >
        <Card className="candidate-dashboard-card !rounded-2xl !border-[#E8E2DC] p-5 shadow-[0_5px_20px_rgba(38,33,30,0.04)] sm:p-6">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-start gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#FDF1E8] text-[#CC4E0B]">
                <UserRound aria-hidden="true" size={21} />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#CC4E0B]">
                  Make a strong first impression
                </p>
                <h2
                  className="mt-1 text-lg font-semibold tracking-tight text-[#26211E]"
                  id="profile-completion-title"
                >
                  Profile completion
                </h2>
                <p className="mt-1 text-sm leading-5 text-[#665C56]">
                  Complete your core details to give recruiters more context.
                </p>
              </div>
            </div>
            <Link
              className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 self-start rounded-xl bg-[#CC4E0B] px-4 py-2 text-sm font-semibold text-white transition duration-200 hover:-translate-y-0.5 hover:bg-[#A93E06] active:translate-y-0 active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F2C5A7] sm:self-center"
              to="/candidate/profile"
            >
              {profileCompletion?.percentage === 100
                ? 'Review profile'
                : 'Complete profile'}
              <ArrowRight aria-hidden="true" size={15} />
            </Link>
          </div>

          {profileLoading ? (
            <div className="mt-6" role="status">
              <span className="sr-only">Loading profile completion...</span>
              <div className="h-2.5 rounded-full bg-[#E8E2DC] motion-safe:animate-pulse" />
            </div>
          ) : profileError ? (
            <p className="mt-5 text-sm text-[#9E2105]" role="alert">
              {profileError}
            </p>
          ) : profileCompletion ? (
            <div className="mt-6">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm text-[#665C56]">
                  {profileCompletion.completed} of {profileCompletion.total} core
                  details complete
                </p>
                <p className="text-sm font-semibold tabular-nums text-[#26211E]">
                  {profileCompletion.percentage}%
                </p>
              </div>
              <div
                aria-label="Profile completion"
                aria-valuemax="100"
                aria-valuemin="0"
                aria-valuenow={profileCompletion.percentage}
                aria-valuetext={`${profileCompletion.completed} of ${profileCompletion.total} core details complete (${profileCompletion.percentage}%)`}
                className="h-2.5 overflow-hidden rounded-full bg-[#E8E2DC]"
                role="progressbar"
              >
                <div
                  className="candidate-dashboard-progress-fill h-full rounded-full bg-gradient-to-r from-[#CC4E0B] to-[#CC4E0B]"
                  style={{ width: `${profileCompletion.percentage}%` }}
                />
              </div>
            </div>
          ) : null}
        </Card>
      </section>

      <section
        aria-label="Application and notification activity"
        className="grid min-w-0 gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(300px,0.85fr)]"
      >
        <Card className="candidate-dashboard-entrance !overflow-hidden !rounded-2xl !border-[#E8E2DC] shadow-[0_5px_20px_rgba(38,33,30,0.04)]">
          <div className="border-b border-[#E8E2DC] px-5 py-4 sm:px-6">
            <DashboardSectionHeading
              description="Your latest applications and their current status."
              title="Application activity"
              action={
                <Link
                  className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-[#CC4E0B] transition-colors hover:text-[#A93E06]"
                  to="/candidate/applications"
                >
                  View all <ArrowRight aria-hidden="true" size={15} />
                </Link>
              }
            />
          </div>
          {error ? (
            <p className="p-5 text-sm text-[#665C56]" role="status">
              Application activity is unavailable.
            </p>
          ) : dashboard?.recentApplications.length ? (
            <ol className="ml-5 border-l border-[#E8E2DC] px-5 py-2 sm:ml-6 sm:px-6">
              {dashboard.recentApplications.map((application) => (
                <li
                  className="relative py-4 pl-5 sm:pl-6"
                  key={application.id}
                >
                  <span
                    aria-hidden="true"
                    className="absolute -left-[6px] top-[25px] z-[1] h-2.5 w-2.5 rounded-full border-2 border-[#CC4E0B] bg-white ring-4 ring-[#FDF1E8]"
                  />
                  <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <h3 className="break-words text-sm font-semibold text-[#26211E]">
                        {application.jobTitle || application.job?.title || 'Job'}
                      </h3>
                      <p className="mt-1 break-words text-sm text-[#665C56]">
                        {application.companyName ||
                          application.job?.companyName ||
                          '—'}
                      </p>
                      <p className="mt-2 text-xs text-[#665C56]">
                        Applied{' '}
                        {formatDate(application.appliedAt || application.createdAt)}
                      </p>
                    </div>
                    <div className="shrink-0 self-start">
                      <ApplicationStatusBadge status={application.status} />
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          ) : dashboard ? (
            <div className="flex flex-col items-center px-5 py-9 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#FDF1E8] text-[#CC4E0B]">
                <BriefcaseBusiness aria-hidden="true" size={21} />
              </span>
              <p className="mt-3 text-sm font-semibold text-[#26211E]">
                No applications yet
              </p>
              <p className="mt-1 text-sm text-[#665C56]">
                When you apply for a role, its progress will appear here.
              </p>
              <Link
                className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-[#CC4E0B] hover:text-[#A93E06]"
                to="/candidate/jobs"
              >
                Browse jobs <ArrowRight aria-hidden="true" size={15} />
              </Link>
            </div>
          ) : (
            <div className="space-y-4 p-5" role="status">
              <span className="sr-only">Loading application activity...</span>
              {[0, 1, 2].map((item) => (
                <div
                  aria-hidden="true"
                  className="flex items-center justify-between gap-4 motion-safe:animate-pulse"
                  key={item}
                >
                  <div className="min-w-0 flex-1">
                    <div className="h-4 w-2/5 rounded bg-[#E8E2DC]" />
                    <div className="mt-2 h-3 w-1/4 rounded bg-[#F4F1EE]" />
                  </div>
                  <div className="h-6 w-24 rounded-full bg-[#F4F1EE]" />
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="candidate-dashboard-entrance !rounded-2xl !border-[#E8E2DC] p-5 shadow-[0_5px_20px_rgba(38,33,30,0.04)] sm:p-6">
          <DashboardSectionHeading
            description="Updates from your candidate workspace."
            title="Recent notifications"
            action={
              <Link
                aria-label="View all notifications"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-[#665C56] transition-colors hover:bg-[#FDF1E8] hover:text-[#A93E06]"
                to="/candidate/notifications"
              >
                <ArrowUpRight aria-hidden="true" size={17} />
              </Link>
            }
          />
          {recentNotifications.length ? (
            <ul className="mt-1 divide-y divide-[#E8E2DC]">
              {recentNotifications.map((notification) => {
                const Icon = getNotificationIcon(notification.type);
                return (
                  <li key={notification.id}>
                    <Link
                      className="group flex gap-3 rounded-xl px-2 py-3 transition-colors hover:bg-[#FDF1E8]"
                      onClick={() => markAsRead(notification.id)}
                      to={notification.link || '/candidate/notifications'}
                    >
                      <span className="relative mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FDF1E8] text-[#CC4E0B]">
                        <Icon aria-hidden="true" size={17} />
                        {!notification.isRead && (
                          <span
                            aria-hidden="true"
                            className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-[#CC4E0B]"
                          />
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-start justify-between gap-2">
                          <span className="line-clamp-1 text-sm font-semibold text-[#26211E]">
                            {notification.title}
                          </span>
                          {!notification.isRead && (
                            <span className="shrink-0 pt-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#CC4E0B]">
                              New
                            </span>
                          )}
                        </span>
                        <span className="mt-1 line-clamp-2 block text-xs leading-5 text-[#665C56]">
                          {notification.message}
                        </span>
                        <span className="mt-2 block text-[11px] text-[#91867F]">
                          {formatDate(notification.createdAt)}
                        </span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="flex flex-col items-center py-9 text-center">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#F4F1EE] text-[#665C56]">
                <Bell aria-hidden="true" size={19} />
              </span>
              <p className="mt-3 text-sm font-semibold text-[#26211E]">
                You&apos;re all caught up
              </p>
              <p className="mt-1 text-sm text-[#665C56]">
                New updates will appear here.
              </p>
            </div>
          )}
        </Card>
      </section>

      <section
        aria-labelledby="latest-opportunities-title"
        className="candidate-dashboard-entrance"
        style={{ animationDelay: '390ms' }}
      >
        <DashboardSectionHeading
          description="Recently posted roles to explore."
          eyebrow="Explore what’s next"
          id="latest-opportunities-title"
          title="Latest opportunities"
          action={
            <Link
              className="inline-flex min-h-10 shrink-0 items-center gap-1 rounded-xl border border-[#E8E2DC] px-3.5 text-sm font-semibold text-[#CC4E0B] transition-colors hover:bg-[#FDF1E8]"
              to="/candidate/jobs"
            >
              View all jobs <ArrowRight aria-hidden="true" size={15} />
            </Link>
          }
        />
        {jobsError ? (
          <Card
            className="!rounded-2xl !border-[#F2C5A7] bg-[#FCEEEB] p-4 text-sm text-[#9E2105] shadow-sm"
            role="alert"
          >
            {jobsError}
          </Card>
        ) : latestJobs === null ? (
          <div
            aria-label="Loading latest opportunities"
            className="grid gap-4 sm:grid-cols-2"
            role="status"
          >
            <span className="sr-only">Loading latest opportunities...</span>
            {[0, 1, 2, 3].map((item) => (
              <div
                aria-hidden="true"
                className="rounded-2xl border border-[#E8E2DC] bg-white p-5 shadow-[0_4px_18px_rgba(38,33,30,0.035)] motion-safe:animate-pulse"
                key={item}
              >
                <div className="h-4 w-2/3 rounded bg-[#E8E2DC]" />
                <div className="mt-3 h-3 w-1/3 rounded bg-[#F4F1EE]" />
                <div className="mt-6 flex gap-3">
                  <div className="h-3 w-1/4 rounded bg-[#F4F1EE]" />
                  <div className="h-3 w-1/4 rounded bg-[#F4F1EE]" />
                </div>
              </div>
            ))}
          </div>
        ) : latestJobs.length ? (
          <div className="grid min-w-0 gap-4 sm:grid-cols-2">
            {latestJobs.map((job, index) => {
              const detailsRoute = `/jobs/${job.id}`;
              const companyInitials = getCompanyInitials(job.companyName);
              const employmentType = formatJobType(
                job.employmentType || job.jobType,
              );

              return (
                <article
                  className="candidate-dashboard-entrance candidate-dashboard-card group flex min-w-0 flex-col rounded-2xl border border-[#E8E2DC] bg-white p-5 shadow-[0_5px_20px_rgba(38,33,30,0.04)]"
                  key={job.id}
                  style={{ animationDelay: `${430 + index * 65}ms` }}
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#E8E2DC] bg-gradient-to-br from-[#FDF1E8] to-[#FDF1E8] text-sm font-bold tracking-wide text-[#26211E]">
                      {companyInitials || (
                        <Building2 aria-hidden="true" size={20} />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-medium text-[#665C56]">
                        {job.companyName || 'Company'}
                      </p>
                      <Link
                        className="mt-1 block break-words text-base font-semibold leading-6 text-[#26211E] transition-colors hover:text-[#A93E06] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F2C5A7]"
                        to={detailsRoute}
                      >
                        {job.title}
                      </Link>
                    </div>
                    {employmentType && (
                      <span className="shrink-0 rounded-full bg-[#F4F1EE] px-2.5 py-1 text-[11px] font-semibold text-[#665C56]">
                        {employmentType}
                      </span>
                    )}
                  </div>
                  {job.description && (
                    <p className="mt-4 line-clamp-2 text-sm leading-5 text-[#665C56]">
                      {job.description}
                    </p>
                  )}
                  <div className="mt-4 flex flex-wrap gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#F4F1EE] px-2.5 py-1.5 text-xs text-[#665C56]">
                      <MapPin aria-hidden="true" size={14} />
                      {job.location || 'Location not specified'}
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#F4F1EE] px-2.5 py-1.5 text-xs text-[#665C56]">
                      <Banknote aria-hidden="true" size={14} />
                      {job.salaryRange || 'Salary not listed'}
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#F4F1EE] px-2.5 py-1.5 text-xs text-[#665C56]">
                      <Clock3 aria-hidden="true" size={14} />
                      {job.experienceRequired || 'Experience not specified'}
                    </span>
                  </div>
                  <div className="mt-auto flex flex-wrap items-center gap-3 border-t border-[#E8E2DC] pt-4">
                    <Link
                      className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-sm font-semibold text-[#665C56] transition-colors hover:text-[#26211E]"
                      to={detailsRoute}
                    >
                      View details
                      <ArrowRight aria-hidden="true" size={14} />
                    </Link>
                    <Link
                      className="ml-auto inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[#FDF1E8] px-3.5 text-sm font-semibold text-[#CC4E0B] transition duration-200 hover:-translate-y-0.5 hover:bg-[#FDF1E8] active:translate-y-0 active:scale-[0.98]"
                      to={detailsRoute}
                    >
                      Apply now
                      <ArrowUpRight aria-hidden="true" size={15} />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <Card className="flex flex-col items-center !rounded-2xl !border-[#E8E2DC] px-5 py-9 text-center shadow-[0_4px_18px_rgba(38,33,30,0.035)]">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#FDF1E8] text-[#CC4E0B]">
              <BriefcaseBusiness aria-hidden="true" size={21} />
            </span>
            <p className="mt-3 text-sm font-semibold text-[#26211E]">
              No open opportunities right now
            </p>
            <p className="mt-1 text-sm text-[#665C56]">
              Check back later or browse all available jobs.
            </p>
            <Link
              className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-[#CC4E0B] hover:text-[#A93E06]"
              to="/candidate/jobs"
            >
              Browse jobs <ArrowRight aria-hidden="true" size={15} />
            </Link>
          </Card>
        )}
      </section>
    </div>
  );
}
