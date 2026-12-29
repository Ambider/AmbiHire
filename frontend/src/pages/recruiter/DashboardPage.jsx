import { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  BriefcaseBusiness,
  CalendarDays,
  ClipboardList,
  Plus,
  UsersRound,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import Badge from '../../components/ui/Badge.jsx';
import Card from '../../components/ui/Card.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import {
  getRecruiterDashboard,
  getRecruiterInterviews,
} from '../../services/recruiter.js';

const statisticCards = [
  { key: 'activeJobs', label: 'Active jobs', icon: BriefcaseBusiness, color: 'bg-[#EAF1FC] text-[#356FC4]' },
  { key: 'totalApplicants', label: 'Total applicants', icon: UsersRound, color: 'bg-[#E5F7F4] text-[#0F766E]' },
  { key: 'shortlisted', label: 'Shortlisted', icon: ClipboardList, color: 'bg-[#F3E8FF] text-[#7E22CE]' },
  { key: 'upcomingInterviews', label: 'Upcoming interviews', icon: CalendarDays, color: 'bg-[#FFF3DF] text-[#A4650A]' },
];

function getScheduledTime(interview) {
  const date = new Date(interview.scheduledAt || interview.scheduled_at);
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatInterviewTime(value) {
  return new Intl.DateTimeFormat('en', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(value);
}

export default function RecruiterDashboardPage() {
  const { user } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [interviews, setInterviews] = useState([]);
  const [interviewsAvailable, setInterviewsAvailable] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      getRecruiterDashboard(user.id),
      getRecruiterInterviews(user.id),
    ]).then(([dashboardResult, interviewResult]) => {
      if (!active) return;
      if (dashboardResult.status === 'fulfilled') {
        setDashboard(dashboardResult.value);
      } else {
        setError(dashboardResult.reason.message || 'Unable to load your dashboard.');
      }
      if (interviewResult.status === 'fulfilled') {
        setInterviews(interviewResult.value);
        setInterviewsAvailable(true);
      } else {
        setError((current) =>
          current
            ? `${current} Interviews could not be loaded.`
            : interviewResult.reason.message || 'Unable to load interviews.',
        );
      }
    });
    return () => {
      active = false;
    };
  }, [user.id]);

  const upcomingInterviews = useMemo(
    () =>
      interviews
        .map((interview) => ({
          ...interview,
          scheduledDate: getScheduledTime(interview),
        }))
        .filter(
          (interview) =>
            interview.scheduledDate &&
            interview.scheduledDate >= new Date() &&
            !['COMPLETED', 'CANCELLED'].includes(
              String(interview.status || '').toUpperCase(),
            ),
        )
        .sort((a, b) => a.scheduledDate - b.scheduledDate)
        .slice(0, 4),
    [interviews],
  );

  return (
    <div className="recruiter-page space-y-6">
      <header className="relative overflow-hidden rounded-[26px] bg-[linear-gradient(120deg,#142B4A_0%,#1B4262_64%,#0F7F77_125%)] p-6 text-white shadow-[0_16px_38px_rgba(20,43,74,0.16)] sm:p-8 lg:p-9">
        <div className="relative z-10 flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-[#A8DCD7]">Recruiter workspace</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
              Good to see you, {user.fullName?.split(' ')[0] || 'Recruiter'}
            </h1>
            <p className="mt-3 text-sm leading-6 text-white/75 sm:text-base">
              Your hiring activity and candidate pipeline, all in one place.
            </p>
          </div>
          <Link
            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-[#142B4A] shadow-sm transition hover:bg-[#F0F7F7] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            to="/recruiter/jobs/new"
          >
            <Plus aria-hidden="true" size={17} />
            Post a Job
          </Link>
        </div>
        <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-32 h-72 w-72 rounded-full border border-white/10" />
        <div aria-hidden="true" className="pointer-events-none absolute -right-2 -top-24 h-52 w-52 rounded-full border border-white/10" />
      </header>

      {error && (
        <Card className="border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
          {error}
        </Card>
      )}

      <section
        aria-label="Recruiter statistics"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {statisticCards.map(({ key, label, icon: Icon, color }) => (
          <Card className="recruiter-page-card rounded-2xl border-[#E5EBF0] p-5 sm:p-6" key={key}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-[#64748B]">{label}</p>
                <p className="mt-3 text-3xl font-semibold tracking-tight text-[#142B4A]">
                  {key === 'upcomingInterviews'
                    ? interviewsAvailable
                      ? upcomingInterviews.length
                      : '—'
                    : dashboard
                      ? dashboard[key] ?? '—'
                      : '—'}
                </p>
              </div>
              <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${color}`}>
                <Icon aria-hidden="true" size={20} />
              </span>
            </div>
          </Card>
        ))}
      </section>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.45fr)_minmax(280px,0.8fr)]">
        <Card className="overflow-hidden rounded-2xl border-[#E5EBF0]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E8EDF2] px-5 py-4 sm:px-6">
            <div>
              <h2 className="font-semibold text-[#142B4A]">Recent applicants</h2>
              <p className="mt-1 text-xs text-[#64748B]">Latest candidates across your job listings</p>
            </div>
            <Link className="inline-flex items-center gap-1 text-sm font-semibold text-[#0F7F77] hover:text-[#0B6F68]" to="/recruiter/jobs">
              Manage jobs <ArrowUpRight aria-hidden="true" size={15} />
            </Link>
          </div>
          {dashboard?.recentApplicants?.length ? (
            <div className="divide-y divide-[#E8EDF2]">
              {dashboard.recentApplicants.slice(0, 6).map((applicant) => (
                <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-6" key={applicant.id}>
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#EAF5F4] text-sm font-semibold text-[#0F7F77]">
                      {(applicant.candidateName || 'C').split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase()}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-[#253449]">
                        {applicant.candidateName || 'Candidate'}
                      </span>
                      <span className="block truncate text-xs text-[#64748B]">
                        {applicant.jobTitle || 'Job title unavailable'}
                      </span>
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge>{applicant.status || 'Applied'}</Badge>
                    <Link
                      aria-label={`View applicants for ${applicant.jobTitle || 'job'}`}
                      className="rounded-lg p-2 text-[#64748B] transition hover:bg-[#F5F7FA] hover:text-[#0F7F77]"
                      to={`/recruiter/jobs/${applicant.jobId}/applicants`}
                    >
                      <ArrowUpRight aria-hidden="true" size={17} />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          ) : dashboard ? (
            <div className="px-6 py-10 text-center">
              <UsersRound aria-hidden="true" className="mx-auto text-[#A3B1C1]" size={25} />
              <p className="mt-3 text-sm font-medium text-[#253449]">No applicants yet</p>
              <p className="mt-1 text-sm text-[#64748B]">New applications will appear here.</p>
            </div>
          ) : error ? (
            <p className="px-6 py-8 text-sm text-[#64748B]">Applicant activity is unavailable.</p>
          ) : (
            <p className="px-6 py-8 text-sm text-[#64748B]">Loading your applicant activity…</p>
          )}
        </Card>

        <Card className="rounded-2xl border-[#E5EBF0] p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-semibold text-[#142B4A]">Upcoming interviews</h2>
              <p className="mt-1 text-xs text-[#64748B]">Based on scheduled interview records</p>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFF3DF] text-[#A4650A]">
              <CalendarDays aria-hidden="true" size={19} />
            </span>
          </div>
          {upcomingInterviews.length ? (
            <div className="mt-5 space-y-3">
              {upcomingInterviews.map((interview) => (
                <div className="rounded-xl border border-[#E8EDF2] bg-[#FAFCFD] p-3.5" key={interview.id}>
                  <p className="truncate text-sm font-semibold text-[#253449]">
                    {interview.candidateName || interview.candidate?.fullName || 'Candidate'}
                  </p>
                  <p className="mt-1 truncate text-xs text-[#64748B]">
                    {interview.jobTitle || interview.application?.job?.title || 'Job title unavailable'}
                  </p>
                  <p className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-[#0F7F77]">
                    <CalendarDays aria-hidden="true" size={14} />
                    {formatInterviewTime(interview.scheduledDate)}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-5 rounded-xl border border-dashed border-[#DCE5EB] px-4 py-8 text-center">
              <p className="text-sm font-medium text-[#253449]">
                {interviewsAvailable ? 'No upcoming interviews' : 'Interview data unavailable'}
              </p>
              <p className="mt-1 text-xs text-[#64748B]">
                {interviewsAvailable
                  ? 'Scheduled interviews with a future date will appear here.'
                  : 'Interview counts are not shown when interview records cannot be loaded.'}
              </p>
            </div>
          )}
          <Link
            className="mt-4 inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl border border-[#D8E5E8] text-sm font-semibold text-[#0F7F77] transition hover:bg-[#F3FAF9]"
            to="/recruiter/interviews"
          >
            View interviews <ArrowUpRight aria-hidden="true" size={15} />
          </Link>
        </Card>
      </div>
    </div>
  );
}
