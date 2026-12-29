import { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpDown,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  Clock3,
  GraduationCap,
  MapPin,
  Search,
  SlidersHorizontal,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import Input from '../../components/ui/Input.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useNotifications } from '../../context/NotificationContext.jsx';
import { applyToJob } from '../../services/applications.js';
import { listInternships } from '../../services/jobs.js';

const categoryOptions = [
  ['ALL', 'All categories'],
  ['SUMMER', 'Summer Internship'],
  ['WINTER', 'Winter Internship'],
  ['GENERAL', 'General Internship'],
];
const workModeOptions = [
  ['ALL', 'Any work mode'],
  ['REMOTE', 'Remote'],
  ['HYBRID', 'Hybrid'],
  ['ON_SITE', 'On-site'],
];
const stipendOptions = [
  ['ALL', 'Any stipend'],
  ['PAID', 'Paid'],
  ['UNPAID', 'Unpaid'],
];
const durationOptions = [
  ['ALL', 'Any duration'],
  ['1', '1 Month'],
  ['2', '2 Months'],
  ['3', '3 Months'],
  ['6', '6 Months'],
  ['FLEXIBLE', 'Flexible'],
];
const educationOptions = [
  ['ALL', 'Any education'],
  ['UNDERGRADUATE', 'Undergraduate'],
  ['POSTGRADUATE', 'Postgraduate'],
  ['B.TECH', 'B.Tech / B.E.'],
  ['BCA', 'BCA'],
  ['MCA', 'MCA'],
  ['OTHER', 'Other supported qualifications'],
];
const sortOptions = [
  ['LATEST', 'Latest'],
  ['DEADLINE', 'Application deadline'],
  ['STIPEND', 'Stipend'],
];

const initialFilters = {
  search: '',
  category: 'ALL',
  workMode: 'ALL',
  stipend: 'ALL',
  duration: 'ALL',
  location: '',
  skills: '',
  education: 'ALL',
  sort: 'LATEST',
};

function firstValue(...values) {
  return values.find(
    (value) => value !== undefined && value !== null && String(value).trim(),
  );
}

function getCategory(internship) {
  return firstValue(
    internship.internshipCategory,
    internship.internship_category,
    internship.category,
    internship.season,
    '',
  );
}

function normalizeCategory(value) {
  const category = String(value || '').toLowerCase();
  if (category.includes('summer')) return 'SUMMER';
  if (category.includes('winter')) return 'WINTER';
  if (category.includes('general')) return 'GENERAL';
  return '';
}

function getWorkMode(internship) {
  const mode = firstValue(
    internship.workMode,
    internship.work_mode,
    internship.workplaceType,
    internship.mode,
  );
  if (mode) return String(mode);
  return /^remote$/i.test(String(internship.location || '').trim())
    ? 'REMOTE'
    : '';
}

function normalizeWorkMode(value) {
  const mode = String(value || '')
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, '_');
  if (mode.includes('REMOTE')) return 'REMOTE';
  if (mode.includes('HYBRID')) return 'HYBRID';
  if (mode.includes('ON_SITE') || mode.includes('ONSITE') || mode.includes('OFFICE')) {
    return 'ON_SITE';
  }
  return '';
}

function getStipend(internship) {
  return firstValue(
    internship.stipendRange,
    internship.stipend_range,
    internship.stipend,
    internship.salaryRange,
    internship.salary_range,
  );
}

function getPaidState(internship) {
  const explicit = firstValue(internship.isPaid, internship.is_paid, internship.paid);
  if (typeof explicit === 'boolean') return explicit;
  if (typeof explicit === 'string') {
    if (/^(true|yes|paid)$/i.test(explicit.trim())) return true;
    if (/^(false|no|unpaid)$/i.test(explicit.trim())) return false;
  }

  const stipendType = String(
    firstValue(internship.stipendType, internship.stipend_type, ''),
  ).toLowerCase();
  if (stipendType.includes('unpaid')) return false;
  if (stipendType.includes('paid')) return true;

  const stipendValue = getStipend(internship);
  if (typeof stipendValue === 'number') return stipendValue > 0;
  const stipend = String(stipendValue || '').toLowerCase();
  if (!stipend) return null;
  if (stipend.includes('unpaid') || stipend.includes('no stipend')) return false;
  if (stipend.includes('paid')) return true;
  const amount = stipend.replace(/,/g, '').match(/\d+(?:\.\d+)?/);
  return amount ? Number(amount[0]) > 0 : null;
}

function getDuration(internship) {
  return firstValue(
    internship.internshipDuration,
    internship.internship_duration,
    internship.duration,
    internship.durationMonths,
    internship.duration_months,
    '',
  );
}

function normalizeDuration(value) {
  const duration = String(value || '').toLowerCase();
  if (duration.includes('flex')) return 'FLEXIBLE';
  const monthMatch = duration.match(/\d+/);
  return monthMatch ? monthMatch[0] : '';
}

function getEligibility(internship) {
  const eligibility = firstValue(
    internship.eligibleQualifications,
    internship.eligible_qualifications,
    internship.eligibleDegree,
    internship.eligible_degree,
    internship.eligibility,
    internship.educationEligibility,
    internship.education_eligibility,
    internship.qualification,
    '',
  );
  return Array.isArray(eligibility) ? eligibility.join(', ') : String(eligibility || '');
}

function getSkills(internship) {
  const skills = firstValue(
    internship.skillsRequired,
    internship.skills_required,
    internship.requiredSkills,
    internship.required_skills,
    '',
  );
  if (Array.isArray(skills)) return skills.map(String).map((skill) => skill.trim()).filter(Boolean);
  return String(skills)
    .split(/[,\n]/)
    .map((skill) => skill.trim())
    .filter(Boolean);
}

function getDeadline(internship) {
  return firstValue(
    internship.applicationDeadline,
    internship.application_deadline,
    internship.lastDateToApply,
    internship.last_date_to_apply,
    internship.deadline,
    '',
  );
}

function getTimestamp(value) {
  const timestamp = new Date(value || '').getTime();
  return Number.isNaN(timestamp) ? null : timestamp;
}

function formatDate(value) {
  const timestamp = getTimestamp(value);
  return timestamp === null
    ? ''
    : new Intl.DateTimeFormat('en', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }).format(timestamp);
}

function getStipendAmount(internship) {
  const stipend = getStipend(internship);
  const amount = Number(stipend);
  if (Number.isFinite(amount)) return amount;
  const firstNumber = String(stipend || '').replace(/,/g, '').match(/\d+(?:\.\d+)?/);
  return firstNumber ? Number(firstNumber[0]) : null;
}

function getLogo(internship) {
  return firstValue(
    internship.companyLogoUrl,
    internship.company_logo_url,
    internship.companyLogo,
    internship.company?.logoUrl,
    internship.company?.logo,
    internship.logoUrl,
    internship.logo,
    '',
  );
}

function getCompany(internship) {
  return firstValue(internship.companyName, internship.company?.name, 'Company');
}

function getCategoryLabel(internship) {
  const raw = getCategory(internship);
  const category = normalizeCategory(raw);
  return (
    categoryOptions.find(([value]) => value === category)?.[1] ||
    (raw ? String(raw).replace(/[_-]+/g, ' ') : '')
  );
}

function getClosingSoon(internship) {
  const deadline = getTimestamp(getDeadline(internship));
  if (deadline === null) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const remainingDays = (deadline - today.getTime()) / (1000 * 60 * 60 * 24);
  return remainingDays >= 0 && remainingDays <= 7;
}

function getInitials(value) {
  return (
    String(value || '')
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join('') || '?'
  );
}

function FilterSelect({ id, label, onChange, options, value }) {
  return (
    <label className="block min-w-0 text-xs font-semibold text-[#52657A]" htmlFor={id}>
      {label}
      <select
        className="mt-1.5 w-full min-w-0 rounded-xl border border-[#DCE5EB] bg-white px-3 py-2.5 text-sm font-normal text-[#253449] outline-none transition focus:border-[#0F9D91] focus:ring-2 focus:ring-[#0F9D91]/10"
        id={id}
        onChange={onChange}
        value={value}
      >
        {options.map(([optionValue, optionLabel]) => (
          <option key={optionValue} value={optionValue}>
            {optionLabel}
          </option>
        ))}
      </select>
    </label>
  );
}

function SummaryCard({ icon: Icon, label, value, tone }) {
  return (
    <Card className="flex items-center gap-3 rounded-2xl border-[#E5EBF0] p-4 shadow-[0_5px_18px_rgba(20,43,74,0.04)] sm:p-5">
      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${tone}`}>
        <Icon aria-hidden="true" size={20} />
      </span>
      <span>
        <span className="block text-xs text-[#64748B] sm:text-sm">{label}</span>
        <span className="mt-0.5 block text-2xl font-semibold tracking-tight text-[#142B4A]">
          {value}
        </span>
      </span>
    </Card>
  );
}

function InternshipCard({ internship, onApply, submitting }) {
  const company = getCompany(internship);
  const skills = getSkills(internship);
  const logo = getLogo(internship);
  const category = getCategoryLabel(internship);
  const mode = getWorkMode(internship);
  const stipend = getStipend(internship);
  const paid = getPaidState(internship);
  const duration = getDuration(internship);
  const eligibility = getEligibility(internship);
  const deadline = getDeadline(internship);
  const posted = firstValue(internship.createdAt, internship.created_at);

  return (
    <Card className="internship-card min-w-0 overflow-hidden rounded-2xl border-[#E5EBF0] bg-white p-4 shadow-[0_5px_18px_rgba(20,43,74,0.04)] sm:p-5">
      <div className="flex min-w-0 items-start gap-3 sm:gap-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#E5EBF0] bg-[#F8FAFC] text-[#356FC4] sm:h-14 sm:w-14">
          {logo ? (
            <img alt={`${company} logo`} className="h-full w-full object-contain" src={logo} />
          ) : (
            <span aria-label={`${company} logo unavailable`} className="text-sm font-bold">
              {getInitials(company)}
            </span>
          )}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <h2 className="break-words text-base font-semibold leading-6 text-[#142B4A] sm:text-lg">
                {internship.title || 'Internship opportunity'}
              </h2>
              <p className="mt-1 break-words text-sm font-medium text-[#52657A]">
                {company}
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {category && (
                <Badge className="!rounded-full !border !border-[#D5E9E7] !bg-[#F0F8F7] !px-2.5 !py-1 !text-xs !font-medium !text-[#176B66]">
                  {category}
                </Badge>
              )}
              {paid !== null && (
                <Badge
                  className={`!rounded-full !border !px-2.5 !py-1 !text-xs !font-medium ${
                    paid
                      ? '!border-[#BBE8C8] !bg-[#EAF7ED] !text-[#15803D]'
                      : '!border-[#E2E8EF] !bg-[#F1F5F9] !text-[#52657A]'
                  }`}
                >
                  {paid ? 'Paid' : 'Unpaid'}
                </Badge>
              )}
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm text-[#64748B]">
            {mode && (
              <span className="inline-flex items-center gap-1.5">
                <BriefcaseBusiness aria-hidden="true" className="text-[#0F7F77]" size={15} />
                {workModeOptions.find(([value]) => value === normalizeWorkMode(mode))?.[1] ||
                  String(mode).replace(/[_-]+/g, ' ')}
              </span>
            )}
            {internship.location && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin aria-hidden="true" className="text-[#0F7F77]" size={15} />
                {internship.location}
              </span>
            )}
            {duration && (
              <span className="inline-flex items-center gap-1.5">
                <Clock3 aria-hidden="true" className="text-[#0F7F77]" size={15} />
                {duration}
              </span>
            )}
            {stipend && (
              <span className="inline-flex items-center gap-1.5">
                <Wallet aria-hidden="true" className="text-[#0F7F77]" size={15} />
                {stipend}
              </span>
            )}
          </div>

          {eligibility && (
            <p className="mt-3 flex items-start gap-2 text-sm leading-5 text-[#52657A]">
              <GraduationCap aria-hidden="true" className="mt-0.5 shrink-0 text-[#0F7F77]" size={16} />
              <span>{eligibility}</span>
            </p>
          )}

          {skills.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {skills.slice(0, 6).map((skill) => (
                <Badge
                  className="!rounded-full !border !border-[#E5EBF0] !bg-[#F8FAFC] !px-2.5 !py-1 !text-xs !font-medium !text-[#52657A]"
                  key={skill}
                >
                  {skill}
                </Badge>
              ))}
              {skills.length > 6 && (
                <span className="self-center text-xs text-[#8492A3]">
                  +{skills.length - 6} more
                </span>
              )}
            </div>
          )}

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#EDF1F4] pt-4">
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#64748B]">
              {deadline && (
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays aria-hidden="true" className="text-[#0F7F77]" size={14} />
                  Apply by {formatDate(deadline)}
                </span>
              )}
              {posted && <span>Posted {formatDate(posted)}</span>}
            </div>
            <div className="flex w-full flex-wrap gap-2 sm:w-auto">
              <Link
                className="inline-flex min-h-10 flex-1 items-center justify-center rounded-xl border border-[#D7E2EA] px-4 py-2 text-sm font-semibold text-[#35516A] transition hover:border-[#B9DCD7] hover:bg-[#F5FAF9] hover:text-[#0F7F77] sm:flex-none"
                to={`/candidate/internships/${internship.id}`}
              >
                View Details
              </Link>
              <Button
                className="min-h-10 flex-1 !rounded-xl !bg-[#0F9D91] !py-2 !font-semibold !text-white hover:!bg-[#0D8B81] disabled:!cursor-wait sm:flex-none"
                disabled={submitting}
                onClick={() => onApply(internship)}
                type="button"
              >
                {submitting ? 'Applying...' : 'Apply Now'}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}

function InternshipSkeleton() {
  return (
    <Card aria-hidden="true" className="animate-pulse rounded-2xl border-[#E5EBF0] p-5">
      <div className="flex gap-4">
        <span className="h-14 w-14 shrink-0 rounded-xl bg-[#E9EEF3]" />
        <div className="flex-1 space-y-3">
          <span className="block h-4 w-2/5 rounded bg-[#E9EEF3]" />
          <span className="block h-3 w-1/4 rounded bg-[#F0F3F6]" />
          <span className="mt-5 block h-3 w-2/3 rounded bg-[#F0F3F6]" />
          <span className="mt-5 block h-10 w-full rounded-xl bg-[#F0F3F6]" />
        </div>
      </div>
    </Card>
  );
}

function matchesEducation(internship, selected) {
  if (selected === 'ALL') return true;
  const eligibility = getEligibility(internship).toLowerCase();
  if (!eligibility) return false;
  if (selected === 'OTHER') {
    return !['undergraduate', 'postgraduate', 'b.tech', 'b.e.', 'bca', 'mca'].some(
      (qualification) => eligibility.includes(qualification),
    );
  }
  if (selected === 'B.TECH') {
    return eligibility.includes('b.tech') || eligibility.includes('b.e.');
  }
  return eligibility.includes(selected.toLowerCase());
}

function matchesFilters(internship, filters) {
  const search = filters.search.trim().toLowerCase();
  const skills = getSkills(internship);
  const searchable = [
    internship.title,
    getCompany(internship),
    internship.location,
    ...skills,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
  const location = filters.location.trim().toLowerCase();
  const skillsSearch = filters.skills.trim().toLowerCase();
  const paid = getPaidState(internship);

  return (
    (!search || searchable.includes(search)) &&
    (filters.category === 'ALL' ||
      normalizeCategory(getCategory(internship)) === filters.category) &&
    (filters.workMode === 'ALL' ||
      normalizeWorkMode(getWorkMode(internship)) === filters.workMode) &&
    (filters.stipend === 'ALL' ||
      (filters.stipend === 'PAID' && paid === true) ||
      (filters.stipend === 'UNPAID' && paid === false)) &&
    (filters.duration === 'ALL' ||
      normalizeDuration(getDuration(internship)) === filters.duration) &&
    (!location || String(internship.location || '').toLowerCase().includes(location)) &&
    (!skillsSearch ||
      skills.some((skill) => skill.toLowerCase().includes(skillsSearch))) &&
    matchesEducation(internship, filters.education)
  );
}

export default function InternshipsPage() {
  const { user } = useAuth();
  const { addNotification } = useNotifications();
  const [internships, setInternships] = useState([]);
  const [filters, setFilters] = useState(initialFilters);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [applicationError, setApplicationError] = useState('');
  const [applicationSuccess, setApplicationSuccess] = useState('');
  const [submittingId, setSubmittingId] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    listInternships({ signal: controller.signal })
      .then(setInternships)
      .catch((requestError) => {
        if (!controller.signal.aborted) {
          setError(requestError.message || 'Unable to load internships.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, []);

  const filteredInternships = useMemo(() => {
    const results = internships.filter((internship) =>
      matchesFilters(internship, filters),
    );
    if (filters.sort === 'DEADLINE') {
      return [...results].sort((a, b) => {
        const aDeadline = getTimestamp(getDeadline(a)) ?? Number.POSITIVE_INFINITY;
        const bDeadline = getTimestamp(getDeadline(b)) ?? Number.POSITIVE_INFINITY;
        return aDeadline - bDeadline;
      });
    }
    if (filters.sort === 'STIPEND') {
      return [...results].sort((a, b) => {
        const aStipend = getStipendAmount(a) ?? Number.NEGATIVE_INFINITY;
        const bStipend = getStipendAmount(b) ?? Number.NEGATIVE_INFINITY;
        return bStipend - aStipend;
      });
    }
    return [...results].sort(
      (a, b) =>
        (getTimestamp(firstValue(b.createdAt, b.created_at)) ?? 0) -
        (getTimestamp(firstValue(a.createdAt, a.created_at)) ?? 0),
    );
  }, [filters, internships]);

  const overview = useMemo(
    () => ({
      total: internships.length,
      paid: internships.filter((internship) => getPaidState(internship) === true)
        .length,
      remote: internships.filter(
        (internship) => normalizeWorkMode(getWorkMode(internship)) === 'REMOTE',
      ).length,
      closing: internships.filter(getClosingSoon).length,
    }),
    [internships],
  );

  async function handleApply(internship) {
    setSubmittingId(String(internship.id));
    setApplicationError('');
    setApplicationSuccess('');
    try {
      await applyToJob(internship.id, user.id, internship);
      const message =
        `Your application for ${internship.title} at ${getCompany(internship)} was submitted.`;
      addNotification({
        title: 'Internship application submitted',
        message,
        type: 'APPLICATION',
        link: '/candidate/applications',
      });
      if (internship.recruiterId) {
        addNotification(
          {
            title: 'New internship applicant received',
            message: `A candidate applied for ${internship.title}.`,
            type: 'APPLICATION',
            link: `/recruiter/jobs/${internship.id}/applicants`,
          },
          internship.recruiterId,
          'RECRUITER',
        );
      }
      setApplicationSuccess(message);
    } catch (requestError) {
      setApplicationError(
        requestError.response?.data?.message ||
          requestError.message ||
          'Unable to submit your application.',
      );
    } finally {
      setSubmittingId('');
    }
  }

  function updateFilter(name, value) {
    setFilters((current) => ({ ...current, [name]: value }));
  }

  function clearFilters() {
    setFilters(initialFilters);
  }

  return (
    <div className="candidate-internships-page mx-auto max-w-7xl space-y-6">
      <header className="relative overflow-hidden rounded-[26px] border border-[#E2EBEF] bg-[linear-gradient(125deg,#F8FBFC_0%,#F0F7F7_58%,#F2F7FB_100%)] p-5 shadow-[0_12px_34px_rgba(20,43,74,0.05)] sm:p-7 lg:p-8">
        <div className="relative z-10 max-w-3xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#D9E8ED] bg-white/80 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-[#0F7F77]">
            <GraduationCap aria-hidden="true" size={15} />
            Student opportunities
          </span>
          <h1 className="mt-4 text-3xl font-semibold tracking-tight text-[#142B4A] sm:text-4xl">
            Explore Internship Opportunities
          </h1>
          <p className="mt-2 text-sm leading-6 text-[#64748B] sm:text-base">
            Discover internships, gain practical experience, develop your skills
            and take the first step towards your career.
          </p>
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -top-20 h-64 w-64 rounded-full bg-[#0F9D91]/[0.07] blur-2xl"
        />
      </header>

      <section aria-label="Internship overview" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          icon={BriefcaseBusiness}
          label="Total internships"
          tone="bg-[#EAF1FC] text-[#356FC4]"
          value={overview.total}
        />
        <SummaryCard
          icon={Wallet}
          label="Paid internships"
          tone="bg-[#EAF7ED] text-[#15803D]"
          value={overview.paid}
        />
        <SummaryCard
          icon={MapPin}
          label="Remote internships"
          tone="bg-[#E5F7F4] text-[#0F766E]"
          value={overview.remote}
        />
        <SummaryCard
          icon={CalendarDays}
          label="Closing soon"
          tone="bg-[#FFF6E5] text-[#B7791F]"
          value={overview.closing}
        />
      </section>

      {applicationSuccess && (
        <Card className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-[#BBE8C8] bg-[#F0FAF5] p-4 text-sm text-[#176B47]" role="status">
          <span>{applicationSuccess}</span>
          <Link className="font-semibold underline underline-offset-2" to="/candidate/applications">
            View applications
          </Link>
        </Card>
      )}
      {applicationError && (
        <Card className="rounded-2xl border-[#FECACA] bg-[#FEF7F7] p-4 text-sm text-[#991B1B]" role="alert">
          {applicationError}
        </Card>
      )}

      <div className="grid items-start gap-5 lg:grid-cols-[270px_minmax(0,1fr)]">
        <Card className="rounded-2xl border-[#E5EBF0] p-4 shadow-[0_5px_18px_rgba(20,43,74,0.04)] sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-base font-semibold text-[#142B4A]">
              <SlidersHorizontal aria-hidden="true" className="text-[#0F7F77]" size={18} />
              Filters
            </h2>
            <button
              className="text-xs font-semibold text-[#0F7F77] transition hover:text-[#0B6F68]"
              onClick={clearFilters}
              type="button"
            >
              Clear all
            </button>
          </div>

          <div className="mt-5 space-y-4">
            <FilterSelect
              id="internship-category"
              label="Internship category"
              onChange={(event) => updateFilter('category', event.target.value)}
              options={categoryOptions}
              value={filters.category}
            />
            <FilterSelect
              id="internship-work-mode"
              label="Work mode"
              onChange={(event) => updateFilter('workMode', event.target.value)}
              options={workModeOptions}
              value={filters.workMode}
            />
            <FilterSelect
              id="internship-stipend"
              label="Stipend"
              onChange={(event) => updateFilter('stipend', event.target.value)}
              options={stipendOptions}
              value={filters.stipend}
            />
            <FilterSelect
              id="internship-duration"
              label="Duration"
              onChange={(event) => updateFilter('duration', event.target.value)}
              options={durationOptions}
              value={filters.duration}
            />
            <div>
              <span className="text-xs font-semibold text-[#52657A]">Location</span>
              <Input
                aria-label="Filter by location"
                className="!mt-1.5 !rounded-xl !border-[#DCE5EB] !py-2.5"
                id="internship-location-filter"
                onChange={(event) => updateFilter('location', event.target.value)}
                placeholder="City or region"
                value={filters.location}
              />
            </div>
            <div>
              <span className="text-xs font-semibold text-[#52657A]">Required skills</span>
              <Input
                aria-label="Filter by required skills"
                className="!mt-1.5 !rounded-xl !border-[#DCE5EB] !py-2.5"
                id="internship-skills-filter"
                onChange={(event) => updateFilter('skills', event.target.value)}
                placeholder="e.g. React, Python"
                value={filters.skills}
              />
            </div>
            <FilterSelect
              id="internship-education"
              label="Education eligibility"
              onChange={(event) => updateFilter('education', event.target.value)}
              options={educationOptions}
              value={filters.education}
            />
          </div>
        </Card>

        <section aria-live="polite" className="min-w-0 space-y-4">
          <Card className="rounded-2xl border-[#E5EBF0] p-4 shadow-[0_5px_18px_rgba(20,43,74,0.04)] sm:p-5">
            <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_220px] md:items-end">
              <div className="min-w-0">
                <span className="text-xs font-semibold text-[#52657A]">Search internships</span>
                <span className="relative mt-1.5 block">
                  <Search
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#8492A3]"
                    size={17}
                  />
                  <Input
                    aria-label="Search title, company, skills or location"
                    className="!rounded-xl !border-[#DCE5EB] !py-2.5 !pl-10"
                    id="internship-search"
                    onChange={(event) => updateFilter('search', event.target.value)}
                    placeholder="Title, company, skills or location"
                    value={filters.search}
                  />
                </span>
              </div>
              <FilterSelect
                id="internship-sort"
                label={
                  <span className="inline-flex items-center gap-1.5">
                    <ArrowUpDown aria-hidden="true" size={13} />
                    Sort by
                  </span>
                }
                onChange={(event) => updateFilter('sort', event.target.value)}
                options={sortOptions}
                value={filters.sort}
              />
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#EDF1F4] pt-4">
              <p className="text-sm font-semibold text-[#253449]">
                {loading
                  ? 'Finding internships...'
                  : `${filteredInternships.length} ${
                      filteredInternships.length === 1
                        ? 'opportunity'
                        : 'opportunities'
                    }`}
              </p>
              <span className="inline-flex items-center gap-1.5 text-xs text-[#64748B]">
                <Sparkles aria-hidden="true" className="text-[#0F7F77]" size={14} />
                Internship listings
              </span>
            </div>
          </Card>

          {error && (
            <Card className="rounded-2xl border-[#FECACA] bg-[#FEF7F7] p-5 text-sm text-[#991B1B]" role="alert">
              <p className="font-semibold">We couldn’t load internships.</p>
              <p className="mt-1">{error}</p>
            </Card>
          )}
          {!error && loading && (
            <div aria-label="Loading internships" className="space-y-3" role="status">
              <span className="sr-only">Loading internships...</span>
              <InternshipSkeleton />
              <InternshipSkeleton />
            </div>
          )}
          {!error && !loading && filteredInternships.length > 0 && (
            <div className="space-y-3">
              {filteredInternships.map((internship) => (
                <InternshipCard
                  internship={internship}
                  key={internship.id}
                  onApply={handleApply}
                  submitting={submittingId === String(internship.id)}
                />
              ))}
            </div>
          )}
          {!error && !loading && filteredInternships.length === 0 && (
            <Card className="flex flex-col items-center rounded-2xl border-dashed border-[#DCE5EB] px-5 py-12 text-center shadow-[0_5px_18px_rgba(20,43,74,0.03)]">
              <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#EAF5F4] text-[#0F7F77]">
                <GraduationCap aria-hidden="true" size={26} />
              </span>
              <h2 className="mt-4 font-semibold text-[#142B4A]">
                {internships.length
                  ? 'No internships match these filters'
                  : 'No internship listings available'}
              </h2>
              <p className="mt-1 max-w-md text-sm leading-6 text-[#64748B]">
                {internships.length
                  ? 'Try adjusting your search or clearing the selected filters.'
                  : 'Internship opportunities will appear here when the jobs service returns open internship listings.'}
              </p>
              {(filters.search ||
                filters.category !== 'ALL' ||
                filters.workMode !== 'ALL' ||
                filters.stipend !== 'ALL' ||
                filters.duration !== 'ALL' ||
                filters.location ||
                filters.skills ||
                filters.education !== 'ALL') && (
                <Button
                  className="mt-4 !rounded-xl !bg-[#0F9D91] !font-semibold !text-white"
                  onClick={clearFilters}
                  type="button"
                >
                  Clear filters
                </Button>
              )}
            </Card>
          )}
        </section>
      </div>
    </div>
  );
}
