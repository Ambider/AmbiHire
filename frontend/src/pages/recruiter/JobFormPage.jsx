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
    <div className="recruiter-page mx-auto max-w-4xl space-y-6">
      <header className="rounded-[24px] border border-[#E8E2DC] bg-[linear-gradient(120deg,#FAF7F4_0%,#FAF7F4_100%)] p-5 sm:p-7">
        <p className="text-sm font-semibold text-[#CC4E0B]">Job listing</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-[#26211E]">
          {id ? 'Edit Job' : 'Post a Job'}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-[#665C56]">
          Share accurate role information to help candidates decide whether this opportunity is right for them.
        </p>
      </header>

      <Card className="rounded-2xl border-[#E8E2DC] p-5 sm:p-7">
        {error && (
          <p className="mb-5 rounded-xl border border-[#F2C5A7] bg-[#FCEEEB] p-3.5 text-sm text-[#9E2105]" role="alert">
            {error}
          </p>
        )}
        <form className="recruiter-job-form space-y-6" onSubmit={handleSubmit}>
          <section aria-labelledby="job-basics-heading" className="space-y-4">
            <div className="border-b border-[#E8E2DC] pb-3">
              <h2 className="font-semibold text-[#26211E]" id="job-basics-heading">Role details</h2>
              <p className="mt-1 text-xs text-[#665C56]">The core information candidates see first.</p>
            </div>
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
                className="mt-1.5 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm font-normal text-ink outline-none focus:border-[#F2C5A7] focus:ring-2 focus:ring-[#F2C5A7]/10"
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
          </section>
          <section aria-labelledby="job-description-heading" className="space-y-4">
          <div className="border-b border-[#E8E2DC] pb-3">
            <h2 className="font-semibold text-[#26211E]" id="job-description-heading">Description</h2>
            <p className="mt-1 text-xs text-[#665C56]">Explain the opportunity in clear, useful terms.</p>
          </div>
          <label
            className="block text-sm font-medium text-ink"
            htmlFor="job-description"
          >
            Job Description
            <textarea
              className="mt-1.5 min-h-48 w-full rounded-xl border border-[#E8E2DC] bg-white px-3.5 py-3 text-sm font-normal leading-6 text-[#26211E] outline-none transition focus:border-[#F2C5A7] focus:ring-4 focus:ring-[#F2C5A7]/10"
              id="job-description"
              name="description"
              onChange={updateField}
              required
              value={form.description}
            />
          </label>
          </section>
          <div className="flex flex-wrap gap-3 border-t border-[#E8E2DC] pt-5">
            <Button
              className="!rounded-xl !bg-[#CC4E0B] !px-5 !py-2.5 !font-semibold hover:!bg-[#A93E06] focus-visible:!outline focus-visible:!outline-2 focus-visible:!outline-offset-2 focus-visible:!outline-[#F2C5A7]"
              disabled={saving}
              type="submit"
            >
              {saving
                ? 'Saving...'
                : id
                  ? 'Save Changes'
                  : 'Publish Job'}
            </Button>
            <Link
              className="inline-flex min-h-10 items-center rounded-xl border border-[#E8E2DC] bg-white px-4 py-2 text-sm font-semibold text-[#26211E] transition hover:border-[#E8E2DC] hover:bg-[#FDF1E8] hover:text-[#A93E06]"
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
