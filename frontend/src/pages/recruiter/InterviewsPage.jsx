import { useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  Clock3,
  ExternalLink,
  UserRound,
  Video,
} from 'lucide-react';
import Badge from '../../components/ui/Badge.jsx';
import Card from '../../components/ui/Card.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { getRecruiterInterviews } from '../../services/recruiter.js';

function getScheduledDate(interview) {
  const date = new Date(interview.scheduledAt || interview.scheduled_at);
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatDateTime(date) {
  return new Intl.DateTimeFormat('en', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

function InterviewCard({ interview, past = false }) {
  const candidateName =
    interview.candidateName || interview.candidate?.fullName || 'Candidate';
  const jobTitle =
    interview.jobTitle || interview.application?.job?.title || 'Job title unavailable';
  const meetingLink = interview.meetingLink || interview.meeting_link;
  const scheduledDate = getScheduledDate(interview);

  return (
    <Card className="recruiter-page-card rounded-2xl border-[#E5EBF0] p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EAF1FC] text-[#356FC4]">
            <CalendarDays aria-hidden="true" size={20} />
          </span>
          <div className="min-w-0">
            <h3 className="break-words font-semibold text-[#142B4A]">{jobTitle}</h3>
            <p className="mt-1 text-sm text-[#64748B]">
              {interview.companyName || interview.application?.job?.companyName || 'Company unavailable'}
            </p>
          </div>
        </div>
        <Badge>{interview.status || (past ? 'Past' : 'Scheduled')}</Badge>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <div className="flex min-w-0 items-start gap-2.5 rounded-xl bg-[#F7F9FB] p-3">
          <UserRound aria-hidden="true" className="mt-0.5 shrink-0 text-[#64748B]" size={17} />
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#8492A3]">Candidate</p>
            <p className="mt-1 break-words text-sm font-medium text-[#253449]">{candidateName}</p>
          </div>
        </div>
        <div className="flex min-w-0 items-start gap-2.5 rounded-xl bg-[#F7F9FB] p-3">
          <Clock3 aria-hidden="true" className="mt-0.5 shrink-0 text-[#64748B]" size={17} />
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#8492A3]">Date & time</p>
            <p className="mt-1 break-words text-sm font-medium text-[#253449]">
              {scheduledDate ? formatDateTime(scheduledDate) : 'Not provided'}
            </p>
          </div>
        </div>
      </div>

      {interview.notes && (
        <p className="mt-4 whitespace-pre-wrap break-words text-sm leading-6 text-[#64748B]">
          <span className="font-semibold text-[#253449]">Notes: </span>
          {interview.notes}
        </p>
      )}
      {meetingLink && (
        <a
          className="mt-4 inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-[#B8D7D5] px-3.5 text-sm font-semibold text-[#0F7F77] transition hover:bg-[#F3FAF9]"
          href={meetingLink}
          rel="noreferrer"
          target="_blank"
        >
          <Video aria-hidden="true" size={16} />
          Join meeting
          <ExternalLink aria-hidden="true" size={14} />
        </a>
      )}
    </Card>
  );
}

export default function RecruiterInterviewsPage() {
  const { user } = useAuth();
  const [interviews, setInterviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    getRecruiterInterviews(user.id)
      .then((items) => {
        if (active) setInterviews(items);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || 'Unable to load interviews.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user.id]);

  const groupedInterviews = useMemo(() => {
    const now = new Date();
    return interviews.reduce(
      (groups, interview) => {
        const scheduledDate = getScheduledDate(interview);
        const status = String(interview.status || '').toUpperCase();
        if (
          status === 'COMPLETED' ||
          status === 'CANCELLED' ||
          (scheduledDate && scheduledDate < now)
        ) {
          groups.past.push(interview);
        } else if (scheduledDate) {
          groups.upcoming.push(interview);
        } else {
          groups.unscheduled.push(interview);
        }
        return groups;
      },
      { upcoming: [], past: [], unscheduled: [] },
    );
  }, [interviews]);

  return (
    <div className="recruiter-page space-y-6">
      <header className="rounded-[24px] border border-[#E2EBEF] bg-[linear-gradient(120deg,#F8FBFC_0%,#F0F7F7_100%)] p-5 sm:p-7">
        <p className="text-sm font-semibold text-[#0F7F77]">Candidate schedule</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-[#142B4A]">Interviews</h1>
        <p className="mt-2 text-sm leading-6 text-[#64748B]">
          Review scheduled conversations and join meetings from one place.
        </p>
        {!loading && !error && (
          <p className="mt-4 inline-flex items-center gap-2 rounded-full border border-white bg-white/80 px-3 py-1.5 text-xs font-medium text-[#52657A]">
            <CalendarDays aria-hidden="true" size={14} />
            {interviews.length} {interviews.length === 1 ? 'interview record' : 'interview records'}
          </p>
        )}
      </header>

      {error && (
        <Card className="border-red-200 bg-red-50 p-5 text-sm text-red-700" role="alert">
          {error}
        </Card>
      )}
      {!error && loading && (
        <Card className="rounded-2xl border-[#E5EBF0] p-5 text-sm text-[#64748B]" role="status">
          Loading interview records…
        </Card>
      )}
      {!error && !loading && interviews.length === 0 && (
        <Card className="flex flex-col items-center rounded-2xl border-dashed border-[#DCE5EB] px-5 py-12 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EAF1FC] text-[#356FC4]">
            <CalendarDays aria-hidden="true" size={24} />
          </span>
          <h2 className="mt-4 font-semibold text-[#142B4A]">No interviews scheduled</h2>
          <p className="mt-1 max-w-sm text-sm leading-6 text-[#64748B]">
            Interviews arranged for your applicants will appear here.
          </p>
        </Card>
      )}
      {!error && !loading && interviews.length > 0 && (
        <div className="space-y-7">
          {[
            ['Upcoming', groupedInterviews.upcoming, false],
            ['Past', groupedInterviews.past, true],
            ['Date not provided', groupedInterviews.unscheduled, false],
          ]
            .filter(([, items]) => items.length)
            .map(([title, items, past]) => (
              <section aria-label={title} className="space-y-3" key={title}>
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-lg font-semibold text-[#142B4A]">{title}</h2>
                  <span className="rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-[#64748B]">
                    {items.length}
                  </span>
                </div>
                <div className="grid gap-4 lg:grid-cols-2">
                  {items.map((interview) => (
                    <InterviewCard
                      interview={interview}
                      key={interview.id}
                      past={past}
                    />
                  ))}
                </div>
              </section>
            ))}
        </div>
      )}
    </div>
  );
}
