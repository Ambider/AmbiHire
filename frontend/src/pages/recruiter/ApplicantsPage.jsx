import { useEffect, useMemo, useState } from 'react';
import { CalendarPlus, ExternalLink, UserRound, Users, X } from 'lucide-react';
import { useParams } from 'react-router-dom';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import Input from '../../components/ui/Input.jsx';
import PageHeader from '../../components/ui/PageHeader.jsx';
import Textarea from '../../components/ui/Textarea.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import FilterPills from '../../components/ui/FilterPills.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useNotifications } from '../../context/NotificationContext.jsx';
import { getRecruiterJob } from '../../services/jobs.js';
import {
  getJobApplicants,
  scheduleInterview,
  updateApplicantStatus,
} from '../../services/recruiter.js';

const statuses = [
  ['ALL', 'All'],
  ['APPLIED', 'Applied'],
  ['SHORTLISTED', 'Shortlisted'],
  ['INTERVIEW', 'Interview'],
  ['HIRED', 'Hired'],
  ['REJECTED', 'Rejected'],
];

const statusOptions = statuses.filter(([value]) => value !== 'ALL');

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? '—'
    : new Intl.DateTimeFormat('en', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }).format(date);
}

function getApplicantSkills(applicant) {
  const skills = applicant.skills || applicant.candidate?.skills;
  if (Array.isArray(skills)) return skills;
  return (skills || '')
    .split(/[,\n]/)
    .map((skill) => skill.trim())
    .filter(Boolean);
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

export default function RecruiterApplicantsPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { addNotification } = useNotifications();
  const [job, setJob] = useState(null);
  const [applicants, setApplicants] = useState([]);
  const [status, setStatus] = useState('ALL');
  const [selectedApplicant, setSelectedApplicant] = useState(null);
  const [scheduleForm, setScheduleForm] = useState({
    scheduledAt: '',
    meetingLink: '',
    notes: '',
  });
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState('');
  const [scheduling, setScheduling] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([getRecruiterJob(id, user.id), getJobApplicants(id)])
      .then(([jobDetails, jobApplicants]) => {
        if (active) {
          setJob(jobDetails);
          setApplicants(jobApplicants);
        }
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError.message || 'Unable to load applicants.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, user.id]);

  const filteredApplicants = useMemo(
    () =>
      status === 'ALL'
        ? applicants
        : applicants.filter((applicant) => applicant.status === status),
    [applicants, status],
  );

  const counts = useMemo(() => {
    const next = { ALL: applicants.length };
    applicants.forEach((applicant) => {
      next[applicant.status] = (next[applicant.status] || 0) + 1;
    });
    return next;
  }, [applicants]);

  async function handleStatusChange(applicant, nextStatus) {
    const applicationId = String(applicant.applicationId || applicant.id);
    setUpdatingId(applicationId);
    setError('');
    setSuccess('');
    try {
      await updateApplicantStatus(applicationId, nextStatus);
      const candidateId = applicant.candidateId || applicant.candidate?.id;
      if (candidateId) {
        addNotification(
          {
            title: 'Application status updated',
            message: `Your application for ${applicant.jobTitle || job.title} is now ${nextStatus.toLowerCase()}.`,
            type: 'APPLICATION',
            link: '/candidate/applications',
          },
          candidateId,
        );
      }
      setApplicants((current) =>
        current.map((item) =>
          String(item.applicationId || item.id) === applicationId
            ? { ...item, status: nextStatus }
            : item,
        ),
      );
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.message);
    } finally {
      setUpdatingId('');
    }
  }

  function openSchedule(applicant) {
    setSelectedApplicant(applicant);
    setScheduleForm({ scheduledAt: '', meetingLink: '', notes: '' });
    setError('');
    setSuccess('');
  }

  async function handleSchedule(event) {
    event.preventDefault();
    setScheduling(true);
    setError('');
    try {
      await scheduleInterview(selectedApplicant, scheduleForm, user.id);
      const candidateId =
        selectedApplicant.candidateId || selectedApplicant.candidate?.id;
      if (candidateId) {
        addNotification(
          {
            title: 'Interview scheduled',
            message: `An interview for ${selectedApplicant.jobTitle || job.title} has been scheduled.`,
            type: 'INTERVIEW',
            link: '/candidate/interviews',
          },
          candidateId,
        );
      }
      setSuccess(
        `Interview scheduled with ${
          selectedApplicant.candidateName ||
          selectedApplicant.candidate?.fullName ||
          'Candidate'
        }.`,
      );
      setSelectedApplicant(null);
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.message);
    } finally {
      setScheduling(false);
    }
  }

  if (loading) {
    return <Card className="p-5 text-body text-muted">Loading applicants...</Card>;
  }

  if (!job) {
    return (
      <Card className="p-5 text-body text-status-danger-text" role="alert">
        {error || 'Job not found.'}
      </Card>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        description={`${applicants.length} ${applicants.length === 1 ? 'applicant' : 'applicants'} in this pipeline — update stages and schedule interviews.`}
        eyebrow="Recruiter workspace · Pipeline"
        title={job.title}
      />

      {error && !selectedApplicant && (
        <Card className="p-4 text-body text-status-danger-text" role="alert">
          {error}
        </Card>
      )}
      {success && (
        <p
          className="rounded-lg border border-status-success-bg bg-status-success-bg px-3.5 py-2.5 text-[13px] font-medium text-status-success-text"
          role="status"
        >
          {success}
        </p>
      )}

      <FilterPills
        counts={counts}
        label="Filter by status"
        onChange={setStatus}
        options={statuses}
        value={status}
      />

      {filteredApplicants.length === 0 ? (
        <Card>
          <EmptyState
            description={
              applicants.length
                ? 'No applicants match this status.'
                : 'No candidates have applied to this job yet.'
            }
            icon={Users}
            title={applicants.length ? 'Nothing in this stage' : 'No applicants yet'}
          />
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="tbl min-w-[560px]">
              <thead>
                <tr>
                  <th>Candidate</th>
                  <th className="hidden lg:table-cell">Skills</th>
                  <th className="hidden sm:table-cell">Applied</th>
                  <th className="hidden lg:table-cell">Resume</th>
                  <th>Status</th>
                  <th className="text-right">Interview</th>
                </tr>
              </thead>
              <tbody>
                {filteredApplicants.map((applicant) => {
                  const resumeUrl =
                    applicant.resumeUrl ||
                    applicant.resume_url ||
                    applicant.candidate?.resumeUrl;
                  const applicationId = String(
                    applicant.applicationId || applicant.id,
                  );
                  const name =
                    applicant.candidateName ||
                    applicant.candidate?.fullName ||
                    'Candidate';
                  const email = applicant.email || applicant.candidate?.email;
                  return (
                    <tr key={applicationId}>
                      <td>
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-tint text-[10.5px] font-semibold text-brand">
                            {getInitials(name)}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-ink">{name}</p>
                            {email && (
                              <p className="mt-0.5 truncate text-[11.5px] text-faint">{email}</p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="hidden lg:table-cell">
                        <div className="flex max-w-56 flex-wrap gap-1">
                          {getApplicantSkills(applicant).length ? (
                            getApplicantSkills(applicant).map((skill) => (
                              <span
                                className="rounded-md border border-border bg-surface-secondary/60 px-1.5 py-0.5 text-[10.5px] font-medium text-muted"
                                key={skill}
                              >
                                {skill}
                              </span>
                            ))
                          ) : (
                            <span className="text-[12px] text-faint">—</span>
                          )}
                        </div>
                      </td>
                      <td className="hidden whitespace-nowrap text-muted sm:table-cell">
                        {formatDate(
                          applicant.appliedAt ||
                            applicant.applied_at ||
                            applicant.createdAt,
                        )}
                      </td>
                      <td className="hidden lg:table-cell">
                        {resumeUrl ? (
                          <a
                            className="inline-flex items-center gap-1 whitespace-nowrap text-[12px] font-semibold text-brand hover:text-brand-hover"
                            href={resumeUrl}
                            rel="noreferrer"
                            target="_blank"
                          >
                            View resume
                            <ExternalLink aria-hidden="true" size={12} />
                          </a>
                        ) : (
                          <span className="text-[12px] text-faint">Not provided</span>
                        )}
                      </td>
                      <td>
                        <select
                          aria-label={`Status for ${name}`}
                          className="field h-8 w-[136px] px-2 text-[12px]"
                          disabled={updatingId === applicationId}
                          onChange={(event) =>
                            handleStatusChange(applicant, event.target.value)
                          }
                          value={applicant.status}
                        >
                          {statusOptions.map(([value, label]) => (
                            <option key={value} value={value}>
                              {label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="text-right">
                        <button
                          className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg border border-border px-2.5 text-[12px] font-medium text-ink transition-colors hover:border-brand/40 hover:bg-brand-tint hover:text-brand"
                          onClick={() => openSchedule(applicant)}
                          type="button"
                        >
                          <CalendarPlus aria-hidden="true" size={13} />
                          Schedule
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {selectedApplicant && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4 backdrop-blur-[1px]"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedApplicant(null);
            }
          }}
        >
          <section
            aria-labelledby="schedule-interview-title"
            aria-modal="true"
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-border bg-surface shadow-pop"
            role="dialog"
          >
            <div className="flex items-start justify-between gap-4 border-b border-border px-5 py-4">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-tint text-brand">
                  <UserRound aria-hidden="true" size={17} />
                </span>
                <div>
                  <h2 className="font-display text-[16px] font-semibold text-ink" id="schedule-interview-title">
                    Schedule interview
                  </h2>
                  <p className="mt-0.5 text-small text-muted">
                    {selectedApplicant.candidateName} · {job.title}
                  </p>
                </div>
              </div>
              <button
                aria-label="Close dialog"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-faint transition-colors hover:bg-surface-secondary hover:text-ink"
                onClick={() => setSelectedApplicant(null)}
                type="button"
              >
                <X aria-hidden="true" size={17} />
              </button>
            </div>
            <form className="space-y-4 p-5" onSubmit={handleSchedule}>
              <Input
                id="interview-scheduled-at"
                label="Date & time"
                name="scheduledAt"
                onChange={(event) =>
                  setScheduleForm((current) => ({
                    ...current,
                    scheduledAt: event.target.value,
                  }))
                }
                required
                type="datetime-local"
                value={scheduleForm.scheduledAt}
              />
              <Input
                id="interview-meeting-link"
                label="Meeting link"
                name="meetingLink"
                onChange={(event) =>
                  setScheduleForm((current) => ({
                    ...current,
                    meetingLink: event.target.value,
                  }))
                }
                placeholder="https://"
                type="url"
                value={scheduleForm.meetingLink}
              />
              <Textarea
                className="min-h-24"
                id="interview-notes"
                label="Notes"
                onChange={(event) =>
                  setScheduleForm((current) => ({
                    ...current,
                    notes: event.target.value,
                  }))
                }
                value={scheduleForm.notes}
              />
              {error && (
                <p className="rounded-lg bg-status-danger-bg px-3 py-2 text-[12.5px] font-medium text-status-danger-text" role="alert">
                  {error}
                </p>
              )}
              <div className="flex justify-end gap-2 border-t border-border pt-4">
                <Button
                  onClick={() => setSelectedApplicant(null)}
                  type="button"
                  variant="secondary"
                >
                  Cancel
                </Button>
                <Button disabled={scheduling} type="submit">
                  {scheduling ? 'Scheduling...' : 'Schedule interview'}
                </Button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
