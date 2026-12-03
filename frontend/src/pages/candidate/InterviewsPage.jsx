import { useEffect, useState } from 'react';
import { CalendarDays, Clock3, Video } from 'lucide-react';
import Badge from '../../components/ui/Badge.jsx';
import Card from '../../components/ui/Card.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { getMyInterviews } from '../../services/candidate.js';

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'Date to be confirmed'
    : new Intl.DateTimeFormat('en', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }).format(date);
}

function formatTime(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'Time to be confirmed'
    : new Intl.DateTimeFormat('en', {
        hour: 'numeric',
        minute: '2-digit',
      }).format(date);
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
    <div>
      <header className="mb-5">
        <h1 className="text-2xl font-semibold">My Interviews</h1>
        <p className="mt-1 text-sm text-muted">
          View the details of your scheduled interviews.
        </p>
      </header>

      {error && (
        <Card className="p-5 text-sm text-red-700" role="alert">
          {error}
        </Card>
      )}
      {!error && loading && (
        <Card className="p-5 text-sm text-muted">Loading interviews...</Card>
      )}
      {!error && !loading && interviews.length === 0 && (
        <Card className="p-8 text-center">
          <h2 className="font-semibold">No interviews scheduled</h2>
          <p className="mt-2 text-sm text-muted">
            Scheduled interviews will appear here.
          </p>
        </Card>
      )}
      {!error && !loading && interviews.length > 0 && (
        <div className="space-y-4">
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
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                  <div>
                    <h2 className="text-lg font-semibold">{title}</h2>
                    <p className="mt-1 text-sm text-muted">{company}</p>
                  </div>
                  <Badge>{interview.status}</Badge>
                </div>
                <div className="mt-4 flex flex-wrap gap-x-6 gap-y-3 text-sm text-muted">
                  <span className="inline-flex items-center gap-2">
                    <CalendarDays size={16} aria-hidden="true" />
                    {formatDate(scheduledAt)}
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <Clock3 size={16} aria-hidden="true" />
                    {formatTime(scheduledAt)}
                  </span>
                </div>
                {interview.notes && (
                  <p className="mt-4 text-sm text-muted">
                    <span className="font-medium text-ink">Notes: </span>
                    {interview.notes}
                  </p>
                )}
                {meetingLink ? (
                  <a
                    className="mt-5 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-hover"
                    href={meetingLink}
                    rel="noreferrer"
                    target="_blank"
                  >
                    <Video size={16} aria-hidden="true" />
                    Join Meeting
                  </a>
                ) : (
                  <p className="mt-5 text-sm text-muted">
                    Meeting link not available.
                  </p>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
