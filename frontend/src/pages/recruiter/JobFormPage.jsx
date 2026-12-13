import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Building2 } from 'lucide-react';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import CardHeader from '../../components/ui/CardHeader.jsx';
import Input from '../../components/ui/Input.jsx';
import PageHeader from '../../components/ui/PageHeader.jsx';
import Select from '../../components/ui/Select.jsx';
import Textarea from '../../components/ui/Textarea.jsx';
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
    return <Card className="p-5 text-body text-muted">Loading job...</Card>;
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <PageHeader
        description="Clear role details get better candidates — pay range and experience are shown up front."
        eyebrow="Recruiter workspace"
        title={id ? 'Edit job' : 'Post a job'}
      />

      <Card className="overflow-hidden">
        <CardHeader
          icon={Building2}
          title="Role details"
          description="Required fields are marked by the browser when left empty"
        />
        <form onSubmit={handleSubmit}>
          <div className="space-y-6 p-5 sm:p-6">
            {error && (
              <p className="rounded-lg bg-status-danger-bg px-3 py-2 text-[12.5px] font-medium text-status-danger-text" role="alert">
                {error}
              </p>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                id="job-title"
                label="Job title"
                name="title"
                onChange={updateField}
                required
                value={form.title}
              />
              <Input
                id="company-name"
                label="Company name"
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
              <Select
                id="job-type"
                label="Job type"
                name="jobType"
                onChange={updateField}
                value={form.jobType}
              >
                {jobTypes.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
              <Input
                id="job-experience"
                label="Experience required"
                name="experienceRequired"
                onChange={updateField}
                placeholder="e.g. 2-4 years"
                value={form.experienceRequired}
              />
              <Input
                id="job-salary"
                label="Salary range"
                name="salaryRange"
                onChange={updateField}
                placeholder="e.g. ₹12-18 LPA"
                value={form.salaryRange}
              />
              <div className="sm:col-span-2">
                <Input
                  hint="Separate skills with commas — they appear as chips on the job page."
                  id="job-skills"
                  label="Skills required"
                  name="skillsRequired"
                  onChange={updateField}
                  placeholder="React, JavaScript, REST APIs"
                  value={form.skillsRequired}
                />
              </div>
            </div>

            <div className="border-t border-border pt-5">
              <Textarea
                className="min-h-44"
                hint="Shown to candidates on the public job page."
                id="job-description"
                label="Job description"
                name="description"
                onChange={updateField}
                required
                value={form.description}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 border-t border-border bg-surface-secondary/40 px-5 py-4 sm:px-6">
            <Button disabled={saving} type="submit">
              {saving
                ? 'Saving...'
                : id
                  ? 'Save changes'
                  : 'Publish job'}
            </Button>
            <Link
              className="inline-flex h-10 items-center justify-center rounded-lg border border-border bg-white px-4 text-sm font-medium text-ink transition-colors hover:bg-surface-secondary"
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
