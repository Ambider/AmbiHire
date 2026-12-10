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
  Sparkles,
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
    iconClass: 'bg-[#EAF1FC] text-[#356FC4]',
    accentClass: 'from-[#4B8FE8] to-[#8FB7F0]',
  },
  {
    key: 'shortlisted',
    label: 'Shortlisted',
    icon: CheckCircle,
    iconClass: 'bg-[#F3E8FF] text-[#7E22CE]',
    accentClass: 'from-[#A855F7] to-[#D8B4FE]',
  },
  {
    key: 'interviews',
    label: 'Interviews',
    icon: CalendarDays,
    iconClass: 'bg-[#E5F7F4] text-[#0F766E]',
    accentClass: 'from-[#0F9D91] to-[#73D1C6]',
  },
  {
    key: 'hired',
    label: 'Hired',
    icon: Award,
    iconClass: 'bg-[#EAF7ED] text-[#15803D]',
    accentClass: 'from-[#22A05A] to-[#86D6A4]',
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
    iconClass: 'bg-[#EAF1FC] text-[#356FC4]',
  },
  {
    title: 'Update profile',
    description: 'Keep your details current',
    to: '/candidate/profile',
    icon: UserRound,
    iconClass: 'bg-[#E5F7F4] text-[#0F766E]',
  },
  {
    title: 'Upload resume',
    description: 'Manage your latest resume',
    to: '/candidate/resume',
    icon: FileText,
    iconClass: 'bg-[#F3E8FF] text-[#7E22CE]',
  },
  {
    title: 'View applications',
    description: 'Follow your application progress',
    to: '/candidate/applications',
    icon: CheckCircle,
    iconClass: 'bg-[#EAF7ED] text-[#15803D]',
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
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#0F7F77]">
            {eyebrow}
          </p>
        )}
        <h2
          className="mt-1 text-lg font-semibold tracking-tight text-[#253449]"
          id={id}
        >
          {title}
        </h2>
        {description && (
          <p className="mt-1 text-sm leading-5 text-[#64748B]">{description}</p>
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
      <section className="candidate-dashboard-entrance candidate-dashboard-hero relative isolate overflow-hidden rounded-[28px] bg-gradient-to-br from-[#142B4A] via-[#17415D] to-[#0F766E] px-5 py-7 text-white shadow-[0_20px_48px_rgba(20,43,74,0.16)] sm:px-8 sm:py-9 lg:px-10 lg:py-10">
        <div className="relative z-10 grid items-center gap-6 lg:grid-cols-[minmax(0,1fr)_250px]">
          <div className="max-w-3xl">
            <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-medium text-white/85 backdrop-blur">
              <Sparkles aria-hidden="true" size={14} />
              Your candidate workspace
            </p>
            <p className="mt-5 text-sm font-medium text-white/75">
              Welcome back, {user.fullName || 'Candidate'}
            </p>
            <h2 className="mt-2 text-[32px] font-semibold leading-[1.12] tracking-[-0.04em] sm:text-4xl lg:text-[42px]">
              Your next opportunity starts here.
            </h2>
            <p className="mt-4 max-w-2xl text-sm leading-6 text-white/75 sm:text-base sm:leading-7">
              Discover opportunities, track your applications and take the next
              step in your career.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Link
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#0F9D91] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(6,47,63,0.18)] transition duration-200 hover:-translate-y-0.5 hover:bg-[#0D8B81] active:translate-y-0 active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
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
          <div aria-hidden="true" className="candidate-dashboard-hero-art hidden lg:block">
            <span className="candidate-dashboard-hero-orbit candidate-dashboard-hero-orbit-one" />
            <span className="candidate-dashboard-hero-orbit candidate-dashboard-hero-orbit-two" />
            <span className="candidate-dashboard-hero-orbit candidate-dashboard-hero-orbit-three" />
            <span className="candidate-dashboard-hero-spark">
              <Sparkles size={22} />
            </span>
          </div>
        </div>
      </section>

      {error && (
        <Card
          className="!rounded-2xl !border-[#FECACA] bg-[#FEF7F7] p-4 text-sm text-[#991B1B] shadow-sm"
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
            className="candidate-dashboard-entrance candidate-dashboard-card group relative isolate overflow-hidden !rounded-2xl !border-[#E7ECF2] p-5 shadow-[0_5px_20px_rgba(20,43,74,0.045)]"
            key={key}
            style={{ animationDelay: `${90 + index * 75}ms` }}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-[#64748B]">{label}</p>
                <p className="mt-4 text-4xl font-semibold leading-none tracking-[-0.04em] text-[#253449]">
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
                    <span aria-hidden="true" className="text-[#CBD5E1]">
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
            <div className="mt-5 flex items-center gap-2 text-xs text-[#64748B]">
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
              className="candidate-dashboard-entrance candidate-dashboard-card group flex min-h-[112px] min-w-0 items-center gap-3 rounded-2xl border border-[#E7ECF2] bg-white p-4 shadow-[0_4px_16px_rgba(20,43,74,0.035)] transition duration-200 hover:border-[#C8D9E7] hover:shadow-[0_12px_26px_rgba(20,43,74,0.075)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F9D91]"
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
                <span className="block truncate text-sm font-semibold text-[#253449]">
                  {title}
                </span>
                <span className="mt-1 block text-xs leading-5 text-[#64748B]">
                  {description}
                </span>
              </span>
              <ArrowRight
                aria-hidden="true"
                className="shrink-0 text-[#94A3B8] transition-transform group-hover:translate-x-0.5 group-hover:text-[#0F7F77]"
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
        <Card className="candidate-dashboard-card !rounded-2xl !border-[#E7ECF2] p-5 shadow-[0_5px_20px_rgba(20,43,74,0.04)] sm:p-6">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-start gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#E5F7F4] text-[#0F766E]">
                <UserRound aria-hidden="true" size={21} />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#0F7F77]">
                  Make a strong first impression
                </p>
                <h2
                  className="mt-1 text-lg font-semibold tracking-tight text-[#253449]"
                  id="profile-completion-title"
                >
                  Profile completion
                </h2>
                <p className="mt-1 text-sm leading-5 text-[#64748B]">
                  Complete your core details to give recruiters more context.
                </p>
              </div>
            </div>
            <Link
              className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 self-start rounded-xl bg-[#142B4A] px-4 py-2 text-sm font-semibold text-white transition duration-200 hover:-translate-y-0.5 hover:bg-[#1B3B62] active:translate-y-0 active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F9D91] sm:self-center"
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
              <div className="h-2.5 rounded-full bg-[#E9EEF3] motion-safe:animate-pulse" />
            </div>
          ) : profileError ? (
            <p className="mt-5 text-sm text-red-700" role="alert">
              {profileError}
            </p>
          ) : profileCompletion ? (
            <div className="mt-6">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm text-[#64748B]">
                  {profileCompletion.completed} of {profileCompletion.total} core
                  details complete
                </p>
                <p className="text-sm font-semibold tabular-nums text-[#253449]">
                  {profileCompletion.percentage}%
                </p>
              </div>
              <div
                aria-label="Profile completion"
                aria-valuemax="100"
                aria-valuemin="0"
                aria-valuenow={profileCompletion.percentage}
                aria-valuetext={`${profileCompletion.completed} of ${profileCompletion.total} core details complete (${profileCompletion.percentage}%)`}
                className="h-2.5 overflow-hidden rounded-full bg-[#E9EEF3]"
                role="progressbar"
              >
                <div
                  className="candidate-dashboard-progress-fill h-full rounded-full bg-gradient-to-r from-[#0F9D91] to-[#4B8FE8]"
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
        <Card className="candidate-dashboard-entrance !overflow-hidden !rounded-2xl !border-[#E7ECF2] shadow-[0_5px_20px_rgba(20,43,74,0.04)]">
          <div className="border-b border-[#E9EEF4] px-5 py-4 sm:px-6">
            <DashboardSectionHeading
              description="Your latest applications and their current status."
              title="Application activity"
              action={
                <Link
                  className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-[#0F7F77] transition-colors hover:text-[#0B6F68]"
                  to="/candidate/applications"
                >
                  View all <ArrowRight aria-hidden="true" size={15} />
                </Link>
              }
            />
          </div>
          {error ? (
            <p className="p-5 text-sm text-[#64748B]" role="status">
              Application activity is unavailable.
            </p>
          ) : dashboard?.recentApplications.length ? (
            <ol className="ml-5 border-l border-[#DCE7EC] px-5 py-2 sm:ml-6 sm:px-6">
              {dashboard.recentApplications.map((application) => (
                <li
                  className="relative py-4 pl-5 sm:pl-6"
                  key={application.id}
                >
                  <span
                    aria-hidden="true"
                    className="absolute -left-[6px] top-[25px] z-[1] h-2.5 w-2.5 rounded-full border-2 border-[#0F9D91] bg-white ring-4 ring-[#EAF5F4]"
                  />
                  <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <h3 className="break-words text-sm font-semibold text-[#253449]">
                        {application.jobTitle || application.job?.title || 'Job'}
                      </h3>
                      <p className="mt-1 break-words text-sm text-[#64748B]">
                        {application.companyName ||
                          application.job?.companyName ||
                          '—'}
                      </p>
                      <p className="mt-2 text-xs text-[#64748B]">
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
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#EAF5F4] text-[#0F7F77]">
                <BriefcaseBusiness aria-hidden="true" size={21} />
              </span>
              <p className="mt-3 text-sm font-semibold text-[#253449]">
                No applications yet
              </p>
              <p className="mt-1 text-sm text-[#64748B]">
                When you apply for a role, its progress will appear here.
              </p>
              <Link
                className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-[#0F7F77] hover:text-[#0B6F68]"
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
                    <div className="h-4 w-2/5 rounded bg-[#E9EEF3]" />
                    <div className="mt-2 h-3 w-1/4 rounded bg-[#F0F3F6]" />
                  </div>
                  <div className="h-6 w-24 rounded-full bg-[#F0F3F6]" />
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="candidate-dashboard-entrance !rounded-2xl !border-[#E7ECF2] p-5 shadow-[0_5px_20px_rgba(20,43,74,0.04)] sm:p-6">
          <DashboardSectionHeading
            description="Updates from your candidate workspace."
            title="Recent notifications"
            action={
              <Link
                aria-label="View all notifications"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-[#64748B] transition-colors hover:bg-[#F5F7FA] hover:text-[#0F7F77]"
                to="/candidate/notifications"
              >
                <ArrowUpRight aria-hidden="true" size={17} />
              </Link>
            }
          />
          {recentNotifications.length ? (
            <ul className="mt-1 divide-y divide-[#EEF1F5]">
              {recentNotifications.map((notification) => {
                const Icon = getNotificationIcon(notification.type);
                return (
                  <li key={notification.id}>
                    <Link
                      className="group flex gap-3 rounded-xl px-2 py-3 transition-colors hover:bg-[#F8FAFC]"
                      onClick={() => markAsRead(notification.id)}
                      to={notification.link || '/candidate/notifications'}
                    >
                      <span className="relative mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EAF5F4] text-[#0F7F77]">
                        <Icon aria-hidden="true" size={17} />
                        {!notification.isRead && (
                          <span
                            aria-hidden="true"
                            className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-[#0F9D91]"
                          />
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-start justify-between gap-2">
                          <span className="line-clamp-1 text-sm font-semibold text-[#253449]">
                            {notification.title}
                          </span>
                          {!notification.isRead && (
                            <span className="shrink-0 pt-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#0F7F77]">
                              New
                            </span>
                          )}
                        </span>
                        <span className="mt-1 line-clamp-2 block text-xs leading-5 text-[#64748B]">
                          {notification.message}
                        </span>
                        <span className="mt-2 block text-[11px] text-[#94A3B8]">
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
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#F1F5F9] text-[#64748B]">
                <Bell aria-hidden="true" size={19} />
              </span>
              <p className="mt-3 text-sm font-semibold text-[#253449]">
                You&apos;re all caught up
              </p>
              <p className="mt-1 text-sm text-[#64748B]">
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
              className="inline-flex min-h-10 shrink-0 items-center gap-1 rounded-xl border border-[#D7E5E8] px-3.5 text-sm font-semibold text-[#0F7F77] transition-colors hover:bg-[#F0F8F7]"
              to="/candidate/jobs"
            >
              View all jobs <ArrowRight aria-hidden="true" size={15} />
            </Link>
          }
        />
        {jobsError ? (
          <Card
            className="!rounded-2xl !border-[#FECACA] bg-[#FEF7F7] p-4 text-sm text-[#991B1B] shadow-sm"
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
                className="rounded-2xl border border-[#E7ECF2] bg-white p-5 shadow-[0_4px_18px_rgba(20,43,74,0.035)] motion-safe:animate-pulse"
                key={item}
              >
                <div className="h-4 w-2/3 rounded bg-[#E9EEF3]" />
                <div className="mt-3 h-3 w-1/3 rounded bg-[#F0F3F6]" />
                <div className="mt-6 flex gap-3">
                  <div className="h-3 w-1/4 rounded bg-[#F0F3F6]" />
                  <div className="h-3 w-1/4 rounded bg-[#F0F3F6]" />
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
                  className="candidate-dashboard-entrance candidate-dashboard-card group flex min-w-0 flex-col rounded-2xl border border-[#E7ECF2] bg-white p-5 shadow-[0_5px_20px_rgba(20,43,74,0.04)]"
                  key={job.id}
                  style={{ animationDelay: `${430 + index * 65}ms` }}
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#E7ECF2] bg-gradient-to-br from-[#F5F8FC] to-[#EAF5F4] text-sm font-bold tracking-wide text-[#142B4A]">
                      {companyInitials || (
                        <Building2 aria-hidden="true" size={20} />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-medium text-[#64748B]">
                        {job.companyName || 'Company'}
                      </p>
                      <Link
                        className="mt-1 block break-words text-base font-semibold leading-6 text-[#253449] transition-colors hover:text-[#0F7F77] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F9D91]"
                        to={detailsRoute}
                      >
                        {job.title}
                      </Link>
                    </div>
                    {employmentType && (
                      <span className="shrink-0 rounded-full bg-[#F1F5F9] px-2.5 py-1 text-[11px] font-semibold text-[#475569]">
                        {employmentType}
                      </span>
                    )}
                  </div>
                  {job.description && (
                    <p className="mt-4 line-clamp-2 text-sm leading-5 text-[#64748B]">
                      {job.description}
                    </p>
                  )}
                  <div className="mt-4 flex flex-wrap gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#F8FAFC] px-2.5 py-1.5 text-xs text-[#64748B]">
                      <MapPin aria-hidden="true" size={14} />
                      {job.location || 'Location not specified'}
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#F8FAFC] px-2.5 py-1.5 text-xs text-[#64748B]">
                      <Banknote aria-hidden="true" size={14} />
                      {job.salaryRange || 'Salary not listed'}
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#F8FAFC] px-2.5 py-1.5 text-xs text-[#64748B]">
                      <Clock3 aria-hidden="true" size={14} />
                      {job.experienceRequired || 'Experience not specified'}
                    </span>
                  </div>
                  <div className="mt-auto flex flex-wrap items-center gap-3 border-t border-[#EEF1F5] pt-4">
                    <Link
                      className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-sm font-semibold text-[#64748B] transition-colors hover:text-[#142B4A]"
                      to={detailsRoute}
                    >
                      View details
                      <ArrowRight aria-hidden="true" size={14} />
                    </Link>
                    <Link
                      className="ml-auto inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[#EAF5F4] px-3.5 text-sm font-semibold text-[#0F7F77] transition duration-200 hover:-translate-y-0.5 hover:bg-[#DFF1EF] active:translate-y-0 active:scale-[0.98]"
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
          <Card className="flex flex-col items-center !rounded-2xl !border-[#E7ECF2] px-5 py-9 text-center shadow-[0_4px_18px_rgba(20,43,74,0.035)]">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#EAF5F4] text-[#0F7F77]">
              <BriefcaseBusiness aria-hidden="true" size={21} />
            </span>
            <p className="mt-3 text-sm font-semibold text-[#253449]">
              No open opportunities right now
            </p>
            <p className="mt-1 text-sm text-[#64748B]">
              Check back later or browse all available jobs.
            </p>
            <Link
              className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-[#0F7F77] hover:text-[#0B6F68]"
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
