import { useEffect, useState } from 'react';
import { CalendarDays, CalendarX2, Clock3, Video } from 'lucide-react';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import PageHeader from '../../components/ui/PageHeader.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { getMyInterviews } from '../../services/candidate.js';

function parseDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatDate(value) {
  const date = parseDate(value);
  return date
    ? new Intl.DateTimeFormat('en', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }).format(date)
    : 'Date to be confirmed';
}

function formatTime(value) {
  const date = parseDate(value);
  return date
    ? new Intl.DateTimeFormat('en', {
        hour: 'numeric',
        minute: '2-digit',
      }).format(date)
    : 'Time to be confirmed';
}

function DateTile({ value }) {
  const date = parseDate(value);
  return (
    <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-xl border border-border bg-surface-secondary/70">
      {date ? (
        <>
          <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-faint">
            {new Intl.DateTimeFormat('en', { month: 'short' }).format(date)}
          </span>
          <span className="font-display text-[22px] font-bold leading-tight text-ink">
            {new Intl.DateTimeFormat('en', { day: 'numeric' }).format(date)}
          </span>
        </>
      ) : (
        <CalendarDays aria-hidden="true" className="text-faint" size={22} />
      )}
    </div>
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

  return (
    <div className="space-y-5">
      <PageHeader
        description="Your scheduled conversations with hiring teams, with the date, time and meeting link."
        eyebrow="Candidate workspace"
        title="My interviews"
      />

      {error && (
        <Card className="p-5 text-body text-status-danger-text" role="alert">
          {error}
        </Card>
      )}
      {!error && loading && (
        <Card className="p-5 text-body text-muted">Loading interviews...</Card>
      )}
      {!error && !loading && interviews.length === 0 && (
        <Card>
          <EmptyState
            description="When a recruiter schedules an interview, it will appear here with its meeting details."
            icon={CalendarX2}
            title="No interviews scheduled"
          />
        </Card>
      )}
      {!error && !loading && interviews.length > 0 && (
        <div className="space-y-3.5">
          {interviews.map((interview) => {
            const scheduledAt =
              interview.scheduledAt ||
              interview.scheduled_at ||
              interview.scheduledDate;
            const title =
              interview.jobTitle ||
              interview.application?.job?.title ||
              'Interview';
            const company =
              interview.companyName ||
              interview.application?.job?.companyName ||
              '';
            const meetingLink =
              interview.meetingLink || interview.meeting_link;

            return (
              <Card className="p-5 sm:p-6" key={interview.id}>
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                  <DateTile value={scheduledAt} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
                      <div className="min-w-0">
                        <h2 className="font-display text-[16px] font-semibold text-ink">
                          {title}
                        </h2>
                        {company && (
                          <p className="mt-0.5 truncate text-[13px] text-muted">{company}</p>
                        )}
                      </div>
                      <Badge>{interview.status}</Badge>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-[13px] text-muted">
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarDays aria-hidden="true" size={14} />
                        {formatDate(scheduledAt)}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Clock3 aria-hidden="true" size={14} />
                        {formatTime(scheduledAt)}
                      </span>
                    </div>
                    {interview.notes && (
                      <p className="mt-3 rounded-lg bg-surface-secondary/70 px-3 py-2.5 text-[12.5px] leading-5 text-muted">
                        <span className="font-semibold text-ink">Notes: </span>
                        {interview.notes}
                      </p>
                    )}
                    <div className="mt-4">
                      {meetingLink ? (
                        <Button href={meetingLink} rel="noreferrer" size="sm" target="_blank">
                          <Video aria-hidden="true" size={15} />
                          Join meeting
                        </Button>
                      ) : (
                        <p className="text-small text-faint">Meeting link not available yet.</p>
                      )}
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
