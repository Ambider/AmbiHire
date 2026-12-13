import { useEffect, useState } from 'react';
import { CalendarDays, Clock3, ExternalLink, Video } from 'lucide-react';
import Badge from '../../components/ui/Badge.jsx';
import Card from '../../components/ui/Card.jsx';
import CardHeader from '../../components/ui/CardHeader.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import PageHeader from '../../components/ui/PageHeader.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { getRecruiterInterviews } from '../../services/recruiter.js';

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'To be confirmed'
    : new Intl.DateTimeFormat('en', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }).format(date);
}

function formatTime(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? '—'
    : new Intl.DateTimeFormat('en', {
        hour: 'numeric',
        minute: '2-digit',
      }).format(date);
}

function getInitials(name = '') {
  return (
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join('') || '?'
  );
}

export default function RecruiterInterviewsPage() {
  const { user } = useAuth();
  const [interviews, setInterviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getRecruiterInterviews(user.id)
      .then(setInterviews)
      .catch((requestError) => {
        setError(requestError.message || 'Unable to load interviews.');
      })
      .finally(() => setLoading(false));
  }, [user.id]);

  return (
    <div className="space-y-5">
      <PageHeader
        description="Every interview booked across your requisitions, with candidate, time and meeting link."
        eyebrow="Recruiter workspace"
        title="Interviews"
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
            description="Schedule an interview from a job's applicant pipeline and it will appear here."
            icon={CalendarDays}
            title="No interviews scheduled"
          />
        </Card>
      )}
      {!error && !loading && interviews.length > 0 && (
        <Card className="overflow-hidden">
          <CardHeader
            description={`${interviews.length} ${interviews.length === 1 ? 'interview' : 'interviews'} across your roles`}
            icon={CalendarDays}
            title="Scheduled interviews"
          />
          <div className="overflow-x-auto">
            <table className="tbl min-w-[560px]">
              <thead>
                <tr>
                  <th>Candidate</th>
                  <th className="hidden md:table-cell">Job title</th>
                  <th>Date & time</th>
                  <th>Meeting</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {interviews.map((interview) => {
                  const scheduledAt =
                    interview.scheduledAt || interview.scheduled_at;
                  const candidateName =
                    interview.candidateName ||
                    interview.candidate?.fullName ||
                    'Candidate';
                  const jobTitle =
                    interview.jobTitle ||
                    interview.application?.job?.title ||
                    'Job';
                  const meetingLink =
                    interview.meetingLink || interview.meeting_link;

                  return (
                    <tr key={interview.id}>
                      <td>
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-tint text-[10.5px] font-semibold text-brand">
                            {getInitials(candidateName)}
                          </span>
                          <span className="font-semibold text-ink">{candidateName}</span>
                        </div>
                      </td>
                      <td className="hidden text-muted md:table-cell">{jobTitle}</td>
                      <td>
                        <div className="whitespace-nowrap">
                          <p className="inline-flex items-center gap-1.5 font-medium text-ink">
                            <CalendarDays aria-hidden="true" className="text-faint" size={13} />
                            {formatDate(scheduledAt)}
                          </p>
                          <p className="mt-0.5 inline-flex items-center gap-1.5 text-[11.5px] text-faint">
                            <Clock3 aria-hidden="true" size={12} />
                            {formatTime(scheduledAt)}
                          </p>
                        </div>
                      </td>
                      <td>
                        {meetingLink ? (
                          <a
                            className="inline-flex items-center gap-1 whitespace-nowrap text-[12px] font-semibold text-brand hover:text-brand-hover"
                            href={meetingLink}
                            rel="noreferrer"
                            target="_blank"
                          >
                            <Video aria-hidden="true" size={13} />
                            Join meeting
                            <ExternalLink aria-hidden="true" size={11} />
                          </a>
                        ) : (
                          <span className="text-[12px] text-faint">Not provided</span>
                        )}
                      </td>
                      <td>
                        <Badge>{interview.status}</Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
