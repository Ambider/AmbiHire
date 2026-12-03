import { useEffect, useState } from 'react';
import Badge from '../../components/ui/Badge.jsx';
import Card from '../../components/ui/Card.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { getRecruiterInterviews } from '../../services/recruiter.js';

function formatDateTime(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'To be confirmed'
    : new Intl.DateTimeFormat('en', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      }).format(date);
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
    <div>
      <header className="mb-5">
        <h1 className="text-2xl font-semibold">Interviews</h1>
        <p className="mt-1 text-sm text-muted">
          View scheduled candidate interviews.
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
        <Card className="p-6 text-sm text-muted">
          No interviews have been scheduled.
        </Card>
      )}
      {!error && !loading && interviews.length > 0 && (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[800px] text-left text-sm">
              <thead className="bg-white text-xs uppercase text-muted">
                <tr>
                  <th className="px-5 py-3 font-medium">Candidate Name</th>
                  <th className="px-5 py-3 font-medium">Job Title</th>
                  <th className="px-5 py-3 font-medium">Date & Time</th>
                  <th className="px-5 py-3 font-medium">Meeting Link</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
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
                      <td className="px-5 py-4 font-medium text-ink">
                        {candidateName}
                      </td>
                      <td className="px-5 py-4 text-muted">{jobTitle}</td>
                      <td className="whitespace-nowrap px-5 py-4 text-muted">
                        {formatDateTime(scheduledAt)}
                      </td>
                      <td className="px-5 py-4">
                        {meetingLink ? (
                          <a
                            className="font-medium text-primary hover:text-primary-hover"
                            href={meetingLink}
                            rel="noreferrer"
                            target="_blank"
                          >
                            Join Meeting
                          </a>
                        ) : (
                          <span className="text-muted">Not provided</span>
                        )}
                      </td>
                      <td className="px-5 py-4">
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
