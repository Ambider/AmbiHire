import { useEffect, useMemo, useState } from 'react';
import { Building2, Clock3, MapPin, Search, SlidersHorizontal, Wallet } from 'lucide-react';
import { Link } from 'react-router-dom';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import CardHeader from '../../components/ui/CardHeader.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import Select from '../../components/ui/Select.jsx';
import { listJobs } from '../../services/jobs.js';

const jobTypes = [
  ['FULL_TIME', 'Full-time'],
  ['PART_TIME', 'Part-time'],
  ['INTERNSHIP', 'Internship'],
  ['REMOTE', 'Remote'],
];

const jobTypeLabels = Object.fromEntries(jobTypes);

function getSkills(job) {
  if (Array.isArray(job.skillsRequired)) return job.skillsRequired;
  return (job.skillsRequired || '')
    .split(/[,\n]/)
    .map((skill) => skill.trim())
    .filter(Boolean);
}

function matchesExperience(job, selectedRange) {
  if (selectedRange === 'any') return true;

  const values = (job.experienceRequired || '').match(/\d+/g);
  const min = values ? Number(values[0]) : 0;
  const max =
    values && values.length > 1
      ? Number(values[1])
      : /\+/.test(job.experienceRequired || '')
        ? Number.POSITIVE_INFINITY
        : min;

  if (selectedRange === 'entry') return min <= 2;
  if (selectedRange === 'mid') return max >= 2 && min <= 5;
  return max >= 5;
}

function formatPostedDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'Recently'
    : new Intl.DateTimeFormat('en', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }).format(date);
}

function companyInitials(name = '') {
  return (
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join('') || 'AH'
  );
}

function JobCard({ job }) {
  const skills = getSkills(job).slice(0, 4);

  return (
    <Card className="p-5 transition-colors hover:border-brand/35">
      <div className="flex flex-col gap-4">
        <div className="flex items-start gap-3.5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-tint font-display text-[13px] font-bold text-brand">
            {companyInitials(job.companyName)}
          </span>
          <div className="min-w-0 flex-1">
            <Link
              className="font-display text-[16px] font-semibold leading-6 tracking-[-0.01em] text-ink transition-colors hover:text-brand"
              to={`/jobs/${job.id}`}
            >
              {job.title}
            </Link>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13px] text-muted">
              <span className="inline-flex items-center gap-1.5">
                <Building2 aria-hidden="true" size={14} />
                {job.companyName}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin aria-hidden="true" size={14} />
                {job.location || 'Location not specified'}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {job.jobType && <Badge tone="brand">{jobTypeLabels[job.jobType] || job.jobType}</Badge>}
          {job.experienceRequired && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-secondary px-2.5 py-1 text-[11px] font-medium text-muted">
              <Clock3 aria-hidden="true" size={12} />
              {job.experienceRequired}
            </span>
          )}
          {job.salaryRange && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-secondary px-2.5 py-1 text-[11px] font-medium text-muted">
              <Wallet aria-hidden="true" size={12} />
              {job.salaryRange}
            </span>
          )}
        </div>

        {skills.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {skills.map((skill) => (
              <span
                className="rounded-md border border-border px-2 py-0.5 text-[11px] font-medium text-muted"
                key={skill}
              >
                {skill}
              </span>
            ))}
          </div>
        )}

        <div className="flex items-center justify-between gap-3 border-t border-border pt-3.5">
          <span className="text-small text-faint">Posted {formatPostedDate(job.createdAt)}</span>
          <Button size="sm" to={`/jobs/${job.id}`} variant="secondary">
            View details
          </Button>
        </div>
      </div>
    </Card>
  );
}

export default function JobsPage() {
  const [keyword, setKeyword] = useState('');
  const [location, setLocation] = useState('');
  const [query, setQuery] = useState({ keyword: '', location: '' });
  const [selectedTypes, setSelectedTypes] = useState([]);
  const [experience, setExperience] = useState('any');
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const apiType = selectedTypes.length === 1 ? selectedTypes[0] : undefined;

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');

    listJobs({
      q: query.keyword,
      location: query.location,
      type: apiType,
      signal: controller.signal,
    })
      .then(setJobs)
      .catch((requestError) => {
        if (!controller.signal.aborted) {
          setError(requestError.message || 'Unable to load jobs.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [query, apiType]);

  const filteredJobs = useMemo(
    () =>
      jobs.filter(
        (job) =>
          (!selectedTypes.length || selectedTypes.includes(job.jobType)) &&
          matchesExperience(job, experience),
      ),
    [jobs, selectedTypes, experience],
  );

  function toggleJobType(type) {
    setSelectedTypes((current) =>
      current.includes(type)
        ? current.filter((selected) => selected !== type)
        : [...current, type],
    );
  }

  function handleSearch(event) {
    event.preventDefault();
    setQuery({ keyword: keyword.trim(), location: location.trim() });
  }

  return (
    <div>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="eyebrow mb-2">Job discovery</p>
          <h1 className="font-display text-[26px] font-bold leading-tight tracking-tight text-ink sm:text-[30px]">
            Find your next opportunity
          </h1>
          <p className="mt-1.5 max-w-2xl text-body text-muted">
            Verified roles from hiring teams on AmbiHire, with the pay range and experience level up front.
          </p>
        </div>
      </div>

      <Card className="mt-5 p-3 sm:p-4">
        <form
          className="grid gap-2.5 sm:grid-cols-[1fr_1fr_auto]"
          onSubmit={handleSearch}
        >
          <label className="relative block">
            <span className="sr-only">Keyword</span>
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint"
              size={16}
            />
            <input
              className="field pl-9"
              id="job-keyword"
              onChange={(event) => setKeyword(event.target.value)}
              placeholder="Job title, company, or skill"
              value={keyword}
            />
          </label>
          <label className="relative block">
            <span className="sr-only">Location</span>
            <MapPin
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint"
              size={16}
            />
            <input
              className="field pl-9"
              id="job-location"
              onChange={(event) => setLocation(event.target.value)}
              placeholder="City or remote"
              value={location}
            />
          </label>
          <Button className="w-full sm:w-auto" type="submit">
            <Search aria-hidden="true" size={15} />
            Search jobs
          </Button>
        </form>
      </Card>

      <div className="mt-6 grid items-start gap-6 md:grid-cols-[236px_minmax(0,1fr)] lg:grid-cols-[264px_minmax(0,1fr)]">
        <Card className="lg:sticky lg:top-24">
          <CardHeader icon={SlidersHorizontal} title="Filters" />
          <div className="p-5">
            <fieldset>
              <legend className="text-[12px] font-semibold text-muted">Job type</legend>
              <div className="mt-3 space-y-2.5">
                {jobTypes.map(([value, label]) => (
                  <label
                    className="flex cursor-pointer items-center gap-2.5 text-[13px] text-ink"
                    key={value}
                  >
                    <input
                      checked={selectedTypes.includes(value)}
                      className="h-4 w-4 rounded border-border text-brand accent-brand focus:ring-brand/20"
                      onChange={() => toggleJobType(value)}
                      type="checkbox"
                    />
                    <span className="flex-1">{label}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="mt-5 border-t border-border pt-5">
              <Select
                id="experience"
                label="Experience"
                onChange={(event) => setExperience(event.target.value)}
                value={experience}
              >
                <option value="any">Any experience</option>
                <option value="entry">0-2 years</option>
                <option value="mid">2-5 years</option>
                <option value="senior">5+ years</option>
              </Select>
            </div>
          </div>
        </Card>

        <section aria-live="polite">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-[16px] font-semibold text-ink">Open roles</h2>
            {!loading && !error && (
              <span className="rounded-full bg-surface-secondary px-2.5 py-1 text-[11px] font-semibold text-muted">
                {filteredJobs.length} {filteredJobs.length === 1 ? 'job' : 'jobs'}
              </span>
            )}
          </div>
          {loading && (
            <Card className="p-5 text-body text-muted">Loading jobs...</Card>
          )}
          {error && (
            <Card className="p-5 text-body text-status-danger-text" role="alert">
              {error}
            </Card>
          )}
          {!loading && !error && filteredJobs.length === 0 && (
            <Card>
              <EmptyState
                description="Try a different keyword, clear the job type filters, or widen the experience range."
                icon={Search}
                title="No jobs match your search"
              />
            </Card>
          )}
          {!loading && !error && filteredJobs.length > 0 && (
            <div className="space-y-3.5">
              {filteredJobs.map((job) => (
                <JobCard key={job.id} job={job} />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
