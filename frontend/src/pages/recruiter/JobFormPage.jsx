import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import Input from '../../components/ui/Input.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import {
  createJob,
  getRecruiterJob,
  updateJob,
} from '../../services/jobs.js';

const emptyJob = {
  title: '',
  companyName: '',
  location: '',
  jobType: 'FULL_TIME',
  experienceRequired: '',
  salaryRange: '',
  skillsRequired: '',
  description: '',
};

const jobTypes = [
  ['FULL_TIME', 'Full-time'],
  ['PART_TIME', 'Part-time'],
  ['INTERNSHIP', 'Internship'],
  ['REMOTE', 'Remote'],
];

export default function RecruiterJobFormPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState(emptyJob);
  const [loading, setLoading] = useState(Boolean(id));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return undefined;

    let active = true;
    getRecruiterJob(id, user.id)
      .then((job) => {
        if (active) {
          setForm({
            title: job.title || '',
            companyName: job.companyName || '',
            location: job.location || '',
            jobType: job.jobType || 'FULL_TIME',
            experienceRequired: job.experienceRequired || '',
            salaryRange: job.salaryRange || '',
            skillsRequired: Array.isArray(job.skillsRequired)
              ? job.skillsRequired.join(', ')
              : job.skillsRequired || '',
            description: job.description || '',
          });
        }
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
  }, [id, user.id]);

  function updateField(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      if (id) {
        await updateJob(id, form, user.id);
      } else {
        await createJob(form, user.id);
      }
      navigate('/recruiter/jobs');
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <Card className="p-5 text-sm text-muted">Loading job...</Card>;
  }

  return (
    <div className="mx-auto max-w-3xl">
      <header className="mb-5">
        <h1 className="text-2xl font-semibold">
          {id ? 'Edit Job' : 'Post a Job'}
        </h1>
        <p className="mt-1 text-sm text-muted">
          Add clear details to help candidates understand the role.
        </p>
      </header>

      <Card className="p-5 sm:p-7">
        {error && (
          <p className="mb-4 text-sm text-red-700" role="alert">
            {error}
          </p>
        )}
        <form className="space-y-5" onSubmit={handleSubmit}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              id="job-title"
              label="Job Title"
              name="title"
              onChange={updateField}
              required
              value={form.title}
            />
            <Input
              id="company-name"
              label="Company Name"
              name="companyName"
              onChange={updateField}
              required
              value={form.companyName}
            />
            <Input
              id="job-location"
              label="Location"
              name="location"
              onChange={updateField}
              required
              value={form.location}
            />
            <label
              className="block text-sm font-medium text-ink"
              htmlFor="job-type"
            >
              Job Type
              <select
                className="mt-1.5 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm font-normal text-ink outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
                id="job-type"
                name="jobType"
                onChange={updateField}
                value={form.jobType}
              >
                {jobTypes.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <Input
              id="job-experience"
              label="Experience Required"
              name="experienceRequired"
              onChange={updateField}
              placeholder="e.g. 2-4 years"
              value={form.experienceRequired}
            />
            <Input
              id="job-salary"
              label="Salary Range"
              name="salaryRange"
              onChange={updateField}
              placeholder="e.g. ₹12-18 LPA"
              value={form.salaryRange}
            />
            <div className="sm:col-span-2">
              <Input
                id="job-skills"
                label="Skills Required"
                name="skillsRequired"
                onChange={updateField}
                placeholder="React, JavaScript, REST APIs"
                value={form.skillsRequired}
              />
            </div>
          </div>
          <label
            className="block text-sm font-medium text-ink"
            htmlFor="job-description"
          >
            Job Description
            <textarea
              className="mt-1.5 min-h-40 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm font-normal text-ink outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
              id="job-description"
              name="description"
              onChange={updateField}
              required
              value={form.description}
            />
          </label>
          <div className="flex flex-wrap gap-3">
            <Button disabled={saving} type="submit">
              {saving
                ? 'Saving...'
                : id
                  ? 'Save Changes'
                  : 'Publish Job'}
            </Button>
            <Link
              className="inline-flex items-center rounded-lg border border-border bg-white px-4 py-2 text-sm font-medium text-ink hover:bg-gray-50"
              to="/recruiter/jobs"
            >
              Cancel
            </Link>
          </div>
        </form>
      </Card>
    </div>
  );
}
