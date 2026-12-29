import { useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { useParams } from 'react-router-dom';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import Input from '../../components/ui/Input.jsx';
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
    return <Card className="p-5 text-sm text-muted">Loading applicants...</Card>;
  }

  if (!job) {
    return (
      <Card className="p-5 text-sm text-[#9E2105]" role="alert">
        {error || 'Job not found.'}
      </Card>
    );
  }

  return (
    <div className="recruiter-page space-y-6">
      <header className="rounded-[24px] border border-[#E8E2DC] bg-[linear-gradient(120deg,#FAF7F4_0%,#FAF7F4_100%)] p-5 sm:p-7">
        <p className="text-sm font-semibold text-[#CC4E0B]">Candidate pipeline</p>
        <h1 className="mt-1 break-words text-2xl font-semibold tracking-tight text-[#26211E] sm:text-3xl">{job.title}</h1>
        <p className="mt-2 text-sm text-[#665C56]">
          Review applications, update candidate status and arrange interviews.
        </p>
      </header>

      {error && !selectedApplicant && (
        <Card className="border-[#F2C5A7] bg-[#FCEEEB] p-4 text-sm text-[#9E2105]" role="alert">
          {error}
        </Card>
      )}
      {success && (
        <p className="rounded-xl border border-[#FDF1E8] bg-[#F4F1EE] p-4 text-sm font-medium text-[#CC4E0B]" role="status">
          {success}
        </p>
      )}

      <section aria-label="Applicant summary" className="grid gap-3 sm:grid-cols-3">
        {[
          ['Total applicants', applicants.length],
          ['Shortlisted', applicants.filter((applicant) => applicant.status === 'SHORTLISTED').length],
          ['In interview', applicants.filter((applicant) => applicant.status === 'INTERVIEW').length],
        ].map(([label, count]) => (
          <Card className="rounded-2xl border-[#E8E2DC] px-5 py-4" key={label}>
            <p className="text-xs font-medium uppercase tracking-wide text-[#665C56]">{label}</p>
            <p className="mt-2 text-2xl font-semibold text-[#26211E]">{count}</p>
          </Card>
        ))}
      </section>

      <div className="flex flex-wrap gap-2" aria-label="Filter by status">
        {statuses.map(([value, label]) => (
          <button
            aria-pressed={status === value}
            className={`rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
              status === value
                ? 'border-[#CC4E0B] bg-[#CC4E0B] text-white'
                : 'border-[#E8E2DC] bg-white text-[#665C56] hover:border-[#CC4E0B] hover:text-[#A93E06]'
            }`}
            key={value}
            onClick={() => setStatus(value)}
            type="button"
          >
            {label}
          </button>
        ))}
      </div>

      {filteredApplicants.length === 0 ? (
        <Card className="rounded-2xl border-[#E8E2DC] p-6 text-sm text-[#665C56]">
          {applicants.length
            ? 'No applicants match this status.'
            : 'No candidates have applied to this job yet.'}
        </Card>
      ) : (
        <div className="space-y-3">
          <div className="grid gap-3 2xl:hidden">
            {filteredApplicants.map((applicant) => {
              const resumeUrl =
                applicant.resumeUrl ||
                applicant.resume_url ||
                applicant.candidate?.resumeUrl;
              const applicationId = String(
                applicant.applicationId || applicant.id,
              );
              const candidateName =
                applicant.candidateName ||
                applicant.candidate?.fullName ||
                'Candidate';
              return (
                <Card className="rounded-2xl border-[#E8E2DC] p-4 sm:p-5" key={applicationId}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="break-words font-semibold text-[#26211E]">{candidateName}</h2>
                      <p className="mt-1 break-all text-sm text-[#665C56]">
                        {applicant.email || applicant.candidate?.email || 'Email unavailable'}
                      </p>
                    </div>
                    <Badge>{applicant.status || 'Status unavailable'}</Badge>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {getApplicantSkills(applicant).length ? (
                      getApplicantSkills(applicant).map((skill) => (
                        <Badge key={skill}>{skill}</Badge>
                      ))
                    ) : (
                      <span className="text-xs text-[#91867F]">Skills not provided</span>
                    )}
                  </div>
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#E8E2DC] pt-4">
                    <span className="text-xs text-[#665C56]">
                      Applied {formatDate(
                        applicant.appliedAt ||
                          applicant.applied_at ||
                          applicant.createdAt,
                      )}
                    </span>
                    {resumeUrl ? (
                      <a
                        className="text-sm font-semibold text-[#CC4E0B] hover:text-[#A93E06]"
                        href={resumeUrl}
                        rel="noreferrer"
                        target="_blank"
                      >
                        View Resume
                      </a>
                    ) : (
                      <span className="text-xs text-[#91867F]">No resume provided</span>
                    )}
                  </div>
                  <div className="mt-4 grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
                    <select
                      aria-label={`Status for ${candidateName}`}
                      className="min-h-10 rounded-xl border border-[#E8E2DC] bg-white px-3 text-sm text-[#26211E] outline-none focus:border-[#F2C5A7]"
                      disabled={updatingId === applicationId}
                      onChange={(event) =>
                        handleStatusChange(applicant, event.target.value)
                      }
                      value={applicant.status}
                    >
                      {statusOptions.map(([value, label]) => (
                        <option key={value} value={value}>{label}</option>
                      ))}
                    </select>
                    <button
                      className="min-h-10 rounded-xl border border-[#E8E2DC] px-3 text-sm font-semibold text-[#CC4E0B] transition hover:bg-[#FDF1E8]"
                      onClick={() => openSchedule(applicant)}
                      type="button"
                    >
                      Schedule Interview
                    </button>
                  </div>
                </Card>
              );
            })}
          </div>
          <Card className="hidden overflow-hidden rounded-2xl border-[#E8E2DC] 2xl:block">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-left text-sm">
              <thead className="bg-white text-xs uppercase text-muted">
                <tr>
                  <th className="px-4 py-3 font-medium">Candidate Name</th>
                  <th className="px-4 py-3 font-medium">Email</th>
                  <th className="px-4 py-3 font-medium">Skills</th>
                  <th className="px-4 py-3 font-medium">Applied Date</th>
                  <th className="px-4 py-3 font-medium">Resume</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Interview</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredApplicants.map((applicant) => {
                  const resumeUrl =
                    applicant.resumeUrl ||
                    applicant.resume_url ||
                    applicant.candidate?.resumeUrl;
                  const applicationId = String(
                    applicant.applicationId || applicant.id,
                  );
                  return (
                    <tr key={applicationId}>
                      <td className="px-4 py-4 font-medium text-ink">
                        {applicant.candidateName ||
                          applicant.candidate?.fullName ||
                          'Candidate'}
                      </td>
                      <td className="px-4 py-4 text-muted">
                        {applicant.email || applicant.candidate?.email || '—'}
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex max-w-56 flex-wrap gap-1.5">
                          {getApplicantSkills(applicant).map((skill) => (
                            <Badge key={skill}>{skill}</Badge>
                          ))}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 text-muted">
                        {formatDate(
                          applicant.appliedAt ||
                            applicant.applied_at ||
                            applicant.createdAt,
                        )}
                      </td>
                      <td className="px-4 py-4">
                        {resumeUrl ? (
                          <a
                            className="whitespace-nowrap font-medium text-primary hover:text-primary-hover"
                            href={resumeUrl}
                            rel="noreferrer"
                            target="_blank"
                          >
                            View Resume
                          </a>
                        ) : (
                          <span className="text-muted">Not provided</span>
                        )}
                      </td>
                      <td className="px-4 py-4">
                        <select
                          aria-label={`Status for ${applicant.candidateName || 'candidate'}`}
                          className="rounded-lg border border-border bg-white px-2 py-1.5 text-xs text-ink outline-none focus:border-[#F2C5A7]"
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
                      <td className="px-4 py-4">
                        <button
                          className="whitespace-nowrap rounded-lg border border-primary px-3 py-1.5 text-xs font-medium text-primary hover:bg-primary-tint"
                          onClick={() => openSchedule(applicant)}
                          type="button"
                        >
                          Schedule Interview
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          </Card>
        </div>
      )}

      {selectedApplicant && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#26211E]/40 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedApplicant(null);
            }
          }}
        >
          <Card
            aria-labelledby="schedule-interview-title"
            aria-modal="true"
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto p-5 sm:p-6"
            role="dialog"
          >
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold" id="schedule-interview-title">
                  Schedule Interview
                </h2>
                <p className="mt-1 text-sm text-muted">
                  {selectedApplicant.candidateName} · {job.title}
                </p>
              </div>
              <button
                aria-label="Close dialog"
                className="rounded-md p-1 text-muted hover:bg-[#FDF1E8] hover:text-ink"
                onClick={() => setSelectedApplicant(null)}
                type="button"
              >
                <X size={20} aria-hidden="true" />
              </button>
            </div>
            <form className="space-y-4" onSubmit={handleSchedule}>
              <Input
                id="interview-scheduled-at"
                label="Date & Time"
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
                label="Meeting Link"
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
              <label
                className="block text-sm font-medium text-ink"
                htmlFor="interview-notes"
              >
                Notes
                <textarea
                  className="mt-1.5 min-h-24 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm font-normal text-ink outline-none focus:border-[#F2C5A7] focus:ring-2 focus:ring-[#F2C5A7]/10"
                  id="interview-notes"
                  onChange={(event) =>
                    setScheduleForm((current) => ({
                      ...current,
                      notes: event.target.value,
                    }))
                  }
                  value={scheduleForm.notes}
                />
              </label>
              {error && (
                <p className="text-sm text-[#9E2105]" role="alert">
                  {error}
                </p>
              )}
              <div className="flex justify-end gap-3">
                <Button
                  onClick={() => setSelectedApplicant(null)}
                  type="button"
                  variant="secondary"
                >
                  Cancel
                </Button>
                <Button disabled={scheduling} type="submit">
                  {scheduling ? 'Scheduling...' : 'Schedule'}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
