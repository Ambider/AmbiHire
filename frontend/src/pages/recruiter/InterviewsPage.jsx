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
    <Card className="recruiter-page-card rounded-2xl border-[#E8E2DC] p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FDF1E8] text-[#CC4E0B]">
            <CalendarDays aria-hidden="true" size={20} />
          </span>
          <div className="min-w-0">
            <h3 className="break-words font-semibold text-[#26211E]">{jobTitle}</h3>
            <p className="mt-1 text-sm text-[#665C56]">
              {interview.companyName || interview.application?.job?.companyName || 'Company unavailable'}
            </p>
          </div>
        </div>
        <Badge>{interview.status || (past ? 'Past' : 'Scheduled')}</Badge>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <div className="flex min-w-0 items-start gap-2.5 rounded-xl bg-[#F4F1EE] p-3">
          <UserRound aria-hidden="true" className="mt-0.5 shrink-0 text-[#665C56]" size={17} />
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#91867F]">Candidate</p>
            <p className="mt-1 break-words text-sm font-medium text-[#26211E]">{candidateName}</p>
          </div>
        </div>
        <div className="flex min-w-0 items-start gap-2.5 rounded-xl bg-[#F4F1EE] p-3">
          <Clock3 aria-hidden="true" className="mt-0.5 shrink-0 text-[#665C56]" size={17} />
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#91867F]">Date & time</p>
            <p className="mt-1 break-words text-sm font-medium text-[#26211E]">
              {scheduledDate ? formatDateTime(scheduledDate) : 'Not provided'}
            </p>
          </div>
        </div>
      </div>

      {interview.notes && (
        <p className="mt-4 whitespace-pre-wrap break-words text-sm leading-6 text-[#665C56]">
          <span className="font-semibold text-[#26211E]">Notes: </span>
          {interview.notes}
        </p>
      )}
      {meetingLink && (
        <a
          className="mt-4 inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-[#E8E2DC] px-3.5 text-sm font-semibold text-[#CC4E0B] transition hover:bg-[#FDF1E8]"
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
      <header className="rounded-[24px] border border-[#E8E2DC] bg-[linear-gradient(120deg,#FAF7F4_0%,#FAF7F4_100%)] p-5 sm:p-7">
        <p className="text-sm font-semibold text-[#CC4E0B]">Candidate schedule</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-[#26211E]">Interviews</h1>
        <p className="mt-2 text-sm leading-6 text-[#665C56]">
          Review scheduled conversations and join meetings from one place.
        </p>
        {!loading && !error && (
          <p className="mt-4 inline-flex items-center gap-2 rounded-full border border-white bg-white/80 px-3 py-1.5 text-xs font-medium text-[#665C56]">
            <CalendarDays aria-hidden="true" size={14} />
            {interviews.length} {interviews.length === 1 ? 'interview record' : 'interview records'}
          </p>
        )}
      </header>

      {error && (
        <Card className="border-[#F2C5A7] bg-[#FCEEEB] p-5 text-sm text-[#9E2105]" role="alert">
          {error}
        </Card>
      )}
      {!error && loading && (
        <Card className="rounded-2xl border-[#E8E2DC] p-5 text-sm text-[#665C56]" role="status">
          Loading interview records…
        </Card>
      )}
      {!error && !loading && interviews.length === 0 && (
        <Card className="flex flex-col items-center rounded-2xl border-dashed border-[#E8E2DC] px-5 py-12 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FDF1E8] text-[#CC4E0B]">
            <CalendarDays aria-hidden="true" size={24} />
          </span>
          <h2 className="mt-4 font-semibold text-[#26211E]">No interviews scheduled</h2>
          <p className="mt-1 max-w-sm text-sm leading-6 text-[#665C56]">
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
                  <h2 className="text-lg font-semibold text-[#26211E]">{title}</h2>
                  <span className="rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-[#665C56]">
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
