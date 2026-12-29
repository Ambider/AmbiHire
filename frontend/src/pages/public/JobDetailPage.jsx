import { useEffect, useState } from 'react';
import { ArrowLeft, BriefcaseBusiness, Building2, MapPin } from 'lucide-react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useNotifications } from '../../context/NotificationContext.jsx';
import { applyToJob } from '../../services/applications.js';
import { getJobById } from '../../services/jobs.js';

const jobTypeLabels = {
  FULL_TIME: 'Full-time',
  PART_TIME: 'Part-time',
  INTERNSHIP: 'Internship',
  REMOTE: 'Remote',
};

function getSkills(job) {
  if (Array.isArray(job.skillsRequired)) return job.skillsRequired;
  return (job.skillsRequired || '')
    .split(/[,\n]/)
    .map((skill) => skill.trim())
    .filter(Boolean);
}

export default function JobDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { addNotification } = useNotifications();
  const location = useLocation();
  const navigate = useNavigate();
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [applicationError, setApplicationError] = useState('');
  const [applied, setApplied] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setJob(null);

    getJobById(id)
      .then((result) => {
        if (active) setJob(result);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || 'Unable to load this job.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  async function handleApply() {
    if (!user) {
      navigate('/login', { state: { from: location } });
      return;
    }
    if (user.role !== 'CANDIDATE') {
      setApplicationError('Only candidate accounts can apply to jobs.');
      return;
    }

    setSubmitting(true);
    setApplicationError('');
    try {
      await applyToJob(job.id, user.id, job);
      addNotification({
        title: 'Application submitted',
        message: `Your application for ${job.title} at ${job.companyName} was submitted.`,
        type: 'APPLICATION',
        link: '/candidate/applications',
      });
      if (job.recruiterId) {
        addNotification(
          {
            title: 'New applicant received',
            message: `A candidate applied for ${job.title}.`,
            type: 'APPLICATION',
            link: `/recruiter/jobs/${job.id}/applicants`,
          },
          job.recruiterId,
          'RECRUITER',
        );
      }
      setApplied(true);
    } catch (requestError) {
      setApplicationError(
        requestError.response?.data?.message ||
          requestError.message ||
          'Unable to submit your application.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl">
      <Link
        className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-primary hover:text-primary-hover"
        to="/jobs"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        Back to jobs
      </Link>

      {loading && (
        <Card className="p-6 text-sm text-muted">Loading job details...</Card>
      )}
      {!loading && error && (
        <Card className="p-6 text-sm text-[#9E2105]" role="alert">
          {error}
        </Card>
      )}
      {!loading && job && (
        <Card className="p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
            <div>
              <h1 className="text-2xl font-semibold">{job.title}</h1>
              <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted">
                <span className="inline-flex items-center gap-2">
                  <Building2 size={16} aria-hidden="true" />
                  {job.companyName}
                </span>
                <span className="inline-flex items-center gap-2">
                  <MapPin size={16} aria-hidden="true" />
                  {job.location}
                </span>
              </div>
            </div>
            <Button
              className="inline-flex items-center justify-center gap-2"
              disabled={applied || submitting}
              onClick={handleApply}
              type="button"
            >
              <BriefcaseBusiness size={16} aria-hidden="true" />
              {applied ? 'Application submitted' : submitting ? 'Applying...' : 'Apply Now'}
            </Button>
          </div>

          <div className="mt-6 grid gap-4 border-y border-border py-5 text-sm sm:grid-cols-3">
            <div>
              <p className="text-muted">Salary range</p>
              <p className="mt-1 font-medium">{job.salaryRange || 'Not specified'}</p>
            </div>
            <div>
              <p className="text-muted">Job type</p>
              <p className="mt-1 font-medium">
                {jobTypeLabels[job.jobType] || job.jobType || 'Not specified'}
              </p>
            </div>
            <div>
              <p className="text-muted">Experience</p>
              <p className="mt-1 font-medium">
                {job.experienceRequired || 'Not specified'}
              </p>
            </div>
          </div>

          <section className="mt-6">
            <h2 className="text-lg font-semibold">About the role</h2>
            <p className="mt-3 whitespace-pre-line text-sm leading-6 text-muted">
              {job.description}
            </p>
          </section>

          <section className="mt-6">
            <h2 className="text-lg font-semibold">Required skills</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {getSkills(job).map((skill) => (
                <Badge key={skill}>{skill}</Badge>
              ))}
            </div>
          </section>

          {applicationError && (
            <p className="mt-5 text-sm text-[#9E2105]" role="alert">
              {applicationError}
            </p>
          )}
        </Card>
      )}
    </div>
  );
}
