import { useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  CircleDot,
  Clock3,
  ExternalLink,
  UserRound,
  Video,
} from 'lucide-react';
import Card from '../../components/ui/Card.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { getMyInterviews } from '../../services/candidate.js';

function getScheduledAt(interview) {
  return (
    interview.scheduledAt ||
    interview.scheduled_at ||
    interview.scheduledDate ||
    ''
  );
}

function getTimestamp(value) {
  const timestamp = new Date(value).getTime();
  return Number.isNaN(timestamp) ? null : timestamp;
}

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'Date not confirmed'
    : new Intl.DateTimeFormat('en', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }).format(date);
}

function formatTime(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'Time not confirmed'
    : new Intl.DateTimeFormat('en', {
        hour: 'numeric',
        minute: '2-digit',
      }).format(date);
}

function formatLabel(value) {
  const label = String(value ?? '')
    .trim()
    .replace(/[_-]+/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
  return label || 'Status unavailable';
}

function getStatusClass(status) {
  const normalized = String(status ?? '').trim().toUpperCase();
  if (['COMPLETED', 'FINISHED', 'PASSED'].includes(normalized)) {
    return 'border-[#BBE8C8] bg-[#EAF7ED] text-[#15803D]';
  }
  if (['CANCELLED', 'CANCELED', 'REJECTED'].includes(normalized)) {
    return 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]';
  }
  if (['SCHEDULED', 'CONFIRMED', 'UPCOMING'].includes(normalized)) {
    return 'border-[#BFE8E2] bg-[#E5F7F4] text-[#0F766E]';
  }
  return 'border-[#DCE7F4] bg-[#F1F6FC] text-[#355D91]';
}

function getOptionalDetails(interview) {
  const interviewer =
    interview.interviewerName ||
    interview.interviewer?.fullName ||
    interview.interviewer?.name ||
    (typeof interview.interviewer === 'string' ? interview.interviewer : '');

  return [
    {
      label: 'Round',
      value: interview.round || interview.interviewRound || interview.roundName,
      icon: CircleDot,
    },
    {
      label: 'Type',
      value: interview.interviewType || interview.type || interview.mode,
      icon: Video,
    },
    { label: 'Interviewer', value: interviewer, icon: UserRound },
  ].filter((detail) => detail.value);
}

function getTitle(interview) {
  return interview.jobTitle || interview.application?.job?.title || 'Interview';
}

function getCompany(interview) {
  return interview.companyName || interview.application?.job?.companyName || '';
}

function InterviewCard({ interview }) {
  const scheduledAt = getScheduledAt(interview);
  const meetingLink = interview.meetingLink || interview.meeting_link;
  const optionalDetails = getOptionalDetails(interview);
  const status = formatLabel(interview.status);

  return (
    <Card className="rounded-2xl border-[#E5EBF0] p-4 shadow-[0_5px_18px_rgba(20,43,74,0.04)] transition duration-200 hover:-translate-y-0.5 hover:border-[#C9DDE2] hover:shadow-[0_12px_28px_rgba(20,43,74,0.08)] sm:p-5 lg:p-6">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#E5F7F4] text-[#0F7F77]">
            <Video aria-hidden="true" size={21} />
          </span>
          <div className="min-w-0">
            <h2 className="break-words text-lg font-semibold leading-6 text-[#142B4A]">
              {getTitle(interview)}
            </h2>
            {getCompany(interview) && (
              <p className="mt-1 break-words text-sm font-medium text-[#52657A]">
                {getCompany(interview)}
              </p>
            )}
          </div>
        </div>
        <span
          className={`inline-flex w-fit shrink-0 items-center rounded-full border px-3 py-1 text-xs font-semibold ${getStatusClass(
            interview.status,
          )}`}
        >
          {status}
        </span>
      </div>

      <div className="mt-5 grid gap-3 rounded-xl border border-[#E8EEF2] bg-[#F8FAFC] p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex items-start gap-2.5">
          <CalendarDays aria-hidden="true" className="mt-0.5 shrink-0 text-[#0F7F77]" size={17} />
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-[#8492A3]">
              Date
            </p>
            <p className="mt-1 text-sm font-medium text-[#253449]">
              {formatDate(scheduledAt)}
            </p>
          </div>
        </div>
        <div className="flex items-start gap-2.5">
          <Clock3 aria-hidden="true" className="mt-0.5 shrink-0 text-[#0F7F77]" size={17} />
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-[#8492A3]">
              Time
            </p>
            <p className="mt-1 text-sm font-medium text-[#253449]">
              {formatTime(scheduledAt)}
            </p>
          </div>
        </div>
        {optionalDetails.map((detail) => (
          <div className="flex min-w-0 items-start gap-2.5" key={detail.label}>
            <detail.icon
              aria-hidden="true"
              className="mt-0.5 shrink-0 text-[#0F7F77]"
              size={17}
            />
            <div className="min-w-0">
              <p className="text-xs font-medium uppercase tracking-wide text-[#8492A3]">
                {detail.label}
              </p>
              <p className="mt-1 break-words text-sm font-medium text-[#253449]">
                {detail.value}
              </p>
            </div>
          </div>
        ))}
      </div>

      {interview.notes && (
        <div className="mt-4 rounded-xl border border-[#E8EEF2] px-4 py-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#8492A3]">
            Notes
          </p>
          <p className="mt-1.5 whitespace-pre-wrap text-sm leading-6 text-[#52657A]">
            {interview.notes}
          </p>
        </div>
      )}

      <div className="mt-4 border-t border-[#EEF2F5] pt-4">
        {meetingLink ? (
          <a
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-[#0F9D91] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0D8B81] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F9D91]"
            href={meetingLink}
            rel="noreferrer"
            target="_blank"
          >
            <Video aria-hidden="true" size={16} />
            Join meeting
            <ExternalLink aria-hidden="true" size={14} />
          </a>
        ) : (
          <p className="text-sm text-[#8492A3]">Meeting link not available</p>
        )}
      </div>
    </Card>
  );
}

function InterviewSection({ emptyDescription, interviews, title }) {
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold tracking-tight text-[#142B4A]">
          {title}
        </h2>
        <span className="rounded-full bg-[#EEF3F6] px-2.5 py-1 text-xs font-semibold text-[#52657A]">
          {interviews.length}
        </span>
      </div>
      {interviews.length ? (
        <div className="space-y-3">
          {interviews.map((interview) => (
            <InterviewCard interview={interview} key={interview.id} />
          ))}
        </div>
      ) : (
        <Card className="rounded-2xl border-dashed border-[#DCE5EB] bg-white/70 p-5 text-sm text-[#64748B]">
          {emptyDescription}
        </Card>
      )}
    </section>
  );
}

function InterviewSkeleton() {
  return (
    <Card
      aria-hidden="true"
      className="animate-pulse rounded-2xl border-[#E5EBF0] p-5"
    >
      <div className="flex items-center gap-4">
        <span className="h-12 w-12 rounded-xl bg-[#E9EEF3]" />
        <div className="flex-1">
          <span className="block h-4 w-2/5 rounded bg-[#E9EEF3]" />
          <span className="mt-2 block h-3 w-1/4 rounded bg-[#F0F3F6]" />
        </div>
        <span className="h-7 w-24 rounded-full bg-[#F0F3F6]" />
      </div>
      <span className="mt-5 block h-20 rounded-xl bg-[#F0F3F6]" />
    </Card>
  );
}

export default function CandidateInterviewsPage() {
  const { user } = useAuth();
  const [interviews, setInterviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    getMyInterviews(user.id, controller.signal)
      .then(setInterviews)
      .catch((requestError) => {
        if (!controller.signal.aborted) {
          setError(requestError.message || 'Unable to load your interviews.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [user.id]);

  const { upcoming, past, unconfirmed } = useMemo(() => {
    const now = Date.now();
    const grouped = { upcoming: [], past: [], unconfirmed: [] };

    interviews.forEach((interview) => {
      const timestamp = getTimestamp(getScheduledAt(interview));
      if (timestamp === null) {
        grouped.unconfirmed.push(interview);
      } else if (timestamp >= now) {
        grouped.upcoming.push(interview);
      } else {
        grouped.past.push(interview);
      }
    });

    grouped.upcoming.sort(
      (a, b) => getTimestamp(getScheduledAt(a)) - getTimestamp(getScheduledAt(b)),
    );
    grouped.past.sort(
      (a, b) => getTimestamp(getScheduledAt(b)) - getTimestamp(getScheduledAt(a)),
    );
    return grouped;
  }, [interviews]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="relative overflow-hidden rounded-[26px] border border-[#E2EBEF] bg-[linear-gradient(125deg,#F8FBFC_0%,#F0F7F7_58%,#F2F7FB_100%)] p-5 shadow-[0_12px_34px_rgba(20,43,74,0.05)] sm:p-7 lg:p-8">
        <div className="relative z-10 max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#D9E8ED] bg-white/80 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-[#0F7F77]">
            <CalendarDays aria-hidden="true" size={14} />
            Candidate workspace
          </span>
          <h1 className="mt-4 text-3xl font-semibold tracking-tight text-[#142B4A] sm:text-4xl">
            My Interviews
          </h1>
          <p className="mt-2 text-sm leading-6 text-[#64748B] sm:text-base">
            Review upcoming conversations and keep the details you need close
            at hand.
          </p>
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -top-20 h-64 w-64 rounded-full bg-[#4B8FE8]/[0.07] blur-2xl"
        />
      </header>

      {error && (
        <Card className="rounded-2xl border-[#FECACA] bg-[#FEF7F7] p-5 text-sm text-[#991B1B]" role="alert">
          <p className="font-semibold">We couldn’t load your interviews.</p>
          <p className="mt-1">{error}</p>
        </Card>
      )}
      {!error && loading && (
        <div aria-label="Loading interviews" className="space-y-3" role="status">
          <span className="sr-only">Loading interviews...</span>
          <InterviewSkeleton />
          <InterviewSkeleton />
        </div>
      )}
      {!error && !loading && interviews.length === 0 && (
        <Card className="flex flex-col items-center rounded-2xl border-[#E5EBF0] px-5 py-12 text-center shadow-[0_5px_18px_rgba(20,43,74,0.04)]">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EAF5F4] text-[#0F7F77]">
            <CalendarDays aria-hidden="true" size={24} />
          </span>
          <h2 className="mt-4 font-semibold text-[#142B4A]">
            No interviews scheduled
          </h2>
          <p className="mt-1 max-w-md text-sm leading-6 text-[#64748B]">
            Interview details will appear here when they are available.
          </p>
        </Card>
      )}
      {!error && !loading && interviews.length > 0 && (
        <div className="space-y-7">
          <InterviewSection
            emptyDescription="No upcoming interviews are currently listed."
            interviews={upcoming}
            title="Upcoming"
          />
          {unconfirmed.length > 0 && (
            <InterviewSection
              emptyDescription=""
              interviews={unconfirmed}
              title="Schedule to be confirmed"
            />
          )}
          <InterviewSection
            emptyDescription="Past interviews will appear here."
            interviews={past}
            title="Past"
          />
        </div>
      )}
    </div>
  );
}
