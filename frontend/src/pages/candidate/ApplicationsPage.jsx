import { useEffect, useMemo, useState } from 'react';
import {
  BriefcaseBusiness,
  CalendarDays,
  CheckCircle2,
  Clock3,
  MapPin,
  Search,
} from 'lucide-react';
import ApplicationStatusBadge from '../../components/ui/ApplicationStatusBadge.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Card from '../../components/ui/Card.jsx';
import Input from '../../components/ui/Input.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { getMyApplications } from '../../services/applications.js';

const statusFilters = [
  { value: 'ALL', label: 'All applications' },
  { value: 'APPLIED', label: 'Applied', statuses: ['APPLIED'] },
  {
    value: 'UNDER_REVIEW',
    label: 'Under review',
    statuses: ['UNDER_REVIEW', 'IN_REVIEW'],
  },
  { value: 'SHORTLISTED', label: 'Shortlisted', statuses: ['SHORTLISTED'] },
  {
    value: 'INTERVIEW',
    label: 'Interview',
    statuses: ['INTERVIEW', 'INTERVIEW_SCHEDULED'],
  },
  {
    value: 'SELECTED',
    label: 'Hired / Selected',
    statuses: ['HIRED', 'SELECTED'],
  },
  { value: 'REJECTED', label: 'Rejected', statuses: ['REJECTED'] },
  { value: 'WITHDRAWN', label: 'Withdrawn', statuses: ['WITHDRAWN'] },
];

const activeStatuses = new Set([
  'APPLIED',
  'UNDER_REVIEW',
  'IN_REVIEW',
  'SHORTLISTED',
  'INTERVIEW',
  'INTERVIEW_SCHEDULED',
]);
const interviewStatuses = new Set(['INTERVIEW', 'INTERVIEW_SCHEDULED']);
const selectedStatuses = new Set(['HIRED', 'SELECTED']);

function normalizeStatus(status) {
  return String(status ?? '')
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, '_');
}

function formatDate(value) {
  if (!value) return 'Date unavailable';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'Date unavailable'
    : new Intl.DateTimeFormat('en', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }).format(date);
}

function getApplicationTitle(application) {
  return application.jobTitle || application.job?.title || 'Job';
}

function getCompanyName(application) {
  return application.companyName || application.job?.companyName || '';
}

function getApplicationType(application) {
  const type = String(
    application.applicationType ||
      application.application_type ||
      application.jobType ||
      application.job_type ||
      application.job?.jobType ||
      application.job?.job_type ||
      '',
  )
    .trim()
    .toUpperCase();
  if (!type) return '';
  return type.includes('INTERNSHIP') ? 'Internship' : 'Job';
}

function getInitials(value) {
  return (
    String(value || '')
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join('') || '—'
  );
}

function SummaryCard({ icon: Icon, label, value, tone }) {
  return (
    <Card className="flex items-center gap-4 rounded-2xl border-[#E5EBF0] p-4 shadow-[0_5px_18px_rgba(20,43,74,0.04)] sm:p-5">
      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${tone}`}>
        <Icon aria-hidden="true" size={20} />
      </span>
      <div>
        <p className="text-sm text-[#64748B]">{label}</p>
        <p className="mt-0.5 text-2xl font-semibold tracking-tight text-[#142B4A]">
          {value}
        </p>
      </div>
    </Card>
  );
}

function ApplicationCard({ application }) {
  const title = getApplicationTitle(application);
  const company = getCompanyName(application);
  const applicationType = getApplicationType(application);
  const location = application.location || application.job?.location;
  const appliedDate = application.appliedAt || application.createdAt;

  return (
    <Card className="flex flex-col gap-5 rounded-2xl border-[#E5EBF0] p-4 shadow-[0_5px_18px_rgba(20,43,74,0.04)] transition duration-200 hover:-translate-y-0.5 hover:border-[#C9DDE2] hover:shadow-[0_12px_28px_rgba(20,43,74,0.08)] sm:p-5 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex min-w-0 items-start gap-4">
        <span
          aria-hidden="true"
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#DDE8EF] bg-[#F0F6F8] text-sm font-bold text-[#264C67]"
        >
          {getInitials(company)}
        </span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="break-words text-base font-semibold leading-6 text-[#142B4A] sm:text-lg">
              {title}
            </h2>
            {applicationType && (
              <Badge
                className={`!rounded-full !border !px-2.5 !py-1 !text-[11px] !font-semibold ${
                  applicationType === 'Internship'
                    ? '!border-[#D5E9E7] !bg-[#F0F8F7] !text-[#176B66]'
                    : '!border-[#DCE7F4] !bg-[#F1F6FC] !text-[#355D91]'
                }`}
              >
                {applicationType}
              </Badge>
            )}
          </div>
          <p className="mt-1 break-words text-sm font-medium text-[#52657A]">
            {company || 'Company unavailable'}
          </p>
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-[#64748B]">
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays aria-hidden="true" className="text-[#0F9D91]" size={15} />
              Applied {formatDate(appliedDate)}
            </span>
            {location && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin aria-hidden="true" className="text-[#0F9D91]" size={15} />
                {location}
              </span>
            )}
          </div>
        </div>
      </div>
      <div className="flex shrink-0 items-center justify-between gap-3 border-t border-[#EEF2F5] pt-4 lg:justify-end lg:border-0 lg:pt-0">
        <span className="text-xs font-medium uppercase tracking-wide text-[#8492A3] lg:hidden">
          Current status
        </span>
        <ApplicationStatusBadge status={application.status} />
      </div>
    </Card>
  );
}

function ApplicationSkeleton() {
  return (
    <Card
      aria-hidden="true"
      className="flex animate-pulse items-center gap-4 rounded-2xl border-[#E5EBF0] p-5"
    >
      <span className="h-12 w-12 shrink-0 rounded-xl bg-[#E9EEF3]" />
      <div className="flex-1">
        <span className="block h-4 w-2/5 rounded bg-[#E9EEF3]" />
        <span className="mt-2 block h-3 w-1/4 rounded bg-[#F0F3F6]" />
        <span className="mt-3 block h-3 w-1/3 rounded bg-[#F0F3F6]" />
      </div>
      <span className="h-7 w-24 rounded-full bg-[#F0F3F6]" />
    </Card>
  );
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

  const summary = useMemo(
    () => ({
      total: applications.length,
      active: applications.filter((application) =>
        activeStatuses.has(normalizeStatus(application.status)),
      ).length,
      interviews: applications.filter((application) =>
        interviewStatuses.has(normalizeStatus(application.status)),
      ).length,
      selected: applications.filter((application) =>
        selectedStatuses.has(normalizeStatus(application.status)),
      ).length,
    }),
    [applications],
  );

  const filteredApplications = useMemo(() => {
    const term = search.trim().toLowerCase();
    const selectedFilter = statusFilters.find((item) => item.value === status);

    return applications.filter((application) => {
      const title = getApplicationTitle(application);
      const company = getCompanyName(application);
      const location = application.location || application.job?.location || '';
      const matchesSearch =
        !term || `${title} ${company} ${location}`.toLowerCase().includes(term);
      const matchesStatus =
        status === 'ALL' ||
        selectedFilter?.statuses?.includes(normalizeStatus(application.status));
      return matchesSearch && matchesStatus;
    });
  }, [applications, search, status]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="relative overflow-hidden rounded-[26px] border border-[#E2EBEF] bg-[linear-gradient(125deg,#F8FBFC_0%,#F0F7F7_58%,#F2F7FB_100%)] p-5 shadow-[0_12px_34px_rgba(20,43,74,0.05)] sm:p-7 lg:p-8">
        <div className="relative z-10 max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#D9E8ED] bg-white/80 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-[#0F7F77]">
            <BriefcaseBusiness aria-hidden="true" size={14} />
            Candidate workspace
          </span>
          <h1 className="mt-4 text-3xl font-semibold tracking-tight text-[#142B4A] sm:text-4xl">
            My Applications
          </h1>
          <p className="mt-2 text-sm leading-6 text-[#64748B] sm:text-base">
            Keep track of your opportunities and see where each application
            stands.
          </p>
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -top-20 h-64 w-64 rounded-full bg-[#0F9D91]/[0.07] blur-2xl"
        />
      </header>

      <section aria-label="Application summary" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          icon={BriefcaseBusiness}
          label="Total applications"
          tone="bg-[#EAF1FC] text-[#356FC4]"
          value={summary.total}
        />
        <SummaryCard
          icon={Clock3}
          label="In progress"
          tone="bg-[#FFF6E5] text-[#B7791F]"
          value={summary.active}
        />
        <SummaryCard
          icon={CalendarDays}
          label="Interviews"
          tone="bg-[#E5F7F4] text-[#0F766E]"
          value={summary.interviews}
        />
        <SummaryCard
          icon={CheckCircle2}
          label="Selected"
          tone="bg-[#EAF7ED] text-[#15803D]"
          value={summary.selected}
        />
      </section>

      <Card className="rounded-2xl border-[#E5EBF0] p-4 shadow-[0_5px_18px_rgba(20,43,74,0.04)] sm:p-5">
        <div className="grid gap-4 lg:grid-cols-[minmax(240px,1fr)_auto] lg:items-center">
          <div className="relative">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#8492A3]"
              size={17}
            />
            <Input
              aria-label="Search by job title, company or location"
              className="!rounded-xl !border-[#DCE5EB] !py-2.5 !pl-10"
              id="application-search"
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search title, company or location"
              value={search}
            />
          </div>
          <p className="text-sm text-[#64748B]" aria-live="polite">
            {loading
              ? 'Loading applications'
              : `${filteredApplications.length} ${
                  filteredApplications.length === 1 ? 'application' : 'applications'
                }`}
          </p>
        </div>
        <div className="mt-4 flex gap-2 overflow-x-auto pb-1" aria-label="Filter by status">
          {statusFilters.map((filter) => (
            <button
              aria-pressed={status === filter.value}
              className={`shrink-0 rounded-full border px-3.5 py-2 text-sm font-medium transition-colors ${
                status === filter.value
                  ? 'border-[#142B4A] bg-[#142B4A] text-white'
                  : 'border-[#E2E8EF] bg-white text-[#52657A] hover:border-[#0F9D91] hover:text-[#0F7F77]'
              }`}
              key={filter.value}
              onClick={() => setStatus(filter.value)}
              type="button"
            >
              {filter.label}
            </button>
          ))}
        </div>
      </Card>

      {error && (
        <Card className="rounded-2xl border-[#FECACA] bg-[#FEF7F7] p-5 text-sm text-[#991B1B]" role="alert">
          <p className="font-semibold">We couldn’t load your applications.</p>
          <p className="mt-1">{error}</p>
        </Card>
      )}
      {!error && loading && (
        <div aria-label="Loading applications" className="space-y-3" role="status">
          <span className="sr-only">Loading applications...</span>
          <ApplicationSkeleton />
          <ApplicationSkeleton />
          <ApplicationSkeleton />
        </div>
      )}
      {!error && !loading && filteredApplications.length === 0 && (
        <Card className="flex flex-col items-center rounded-2xl border-[#E5EBF0] px-5 py-12 text-center shadow-[0_5px_18px_rgba(20,43,74,0.04)]">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EAF5F4] text-[#0F7F77]">
            <BriefcaseBusiness aria-hidden="true" size={24} />
          </span>
          <h2 className="mt-4 font-semibold text-[#142B4A]">
            {applications.length
              ? 'No matching applications'
              : 'Your next opportunity starts here'}
          </h2>
          <p className="mt-1 max-w-md text-sm leading-6 text-[#64748B]">
            {applications.length
              ? 'Try another search or status filter to find an application.'
              : 'Applications you submit will appear here with their latest available status.'}
          </p>
        </Card>
      )}
      {!error && !loading && filteredApplications.length > 0 && (
        <section aria-label="Your applications" className="space-y-3">
          {filteredApplications.map((application) => (
            <ApplicationCard application={application} key={application.id} />
          ))}
        </section>
      )}
    </div>
  );
}
