import { useEffect, useMemo, useState } from 'react';
import { Building2, MapPin, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import Badge from '../../components/ui/Badge.jsx';
import Card from '../../components/ui/Card.jsx';
import Input from '../../components/ui/Input.jsx';
import { listJobs } from '../../services/jobs.js';

const jobTypes = [
  ['FULL_TIME', 'Full-time'],
  ['PART_TIME', 'Part-time'],
  ['INTERNSHIP', 'Internship'],
  ['REMOTE', 'Remote'],
];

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

function JobCard({ job }) {
  const skills = getSkills(job).slice(0, 4);

  return (
    <Card className="p-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row">
        <div className="min-w-0">
          <Link
            className="text-lg font-semibold text-ink hover:text-primary"
            to={`/jobs/${job.id}`}
          >
            {job.title}
          </Link>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2 text-sm text-muted">
            <span className="inline-flex items-center gap-1.5">
              <Building2 size={16} aria-hidden="true" />
              {job.companyName}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin size={16} aria-hidden="true" />
              {job.location}
            </span>
          </div>
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted">
            <span>{job.experienceRequired} experience</span>
            <span>{job.salaryRange}</span>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {skills.map((skill) => (
              <Badge key={skill}>{skill}</Badge>
            ))}
          </div>
        </div>
        <div className="flex shrink-0 flex-row items-center justify-between gap-4 sm:flex-col sm:items-end">
          <span className="text-xs text-muted">
            Posted {formatPostedDate(job.createdAt)}
          </span>
          <Link
            className="rounded-lg border border-primary px-4 py-2 text-sm font-medium text-primary hover:bg-primary-tint"
            to={`/jobs/${job.id}`}
          >
            View Details
          </Link>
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
      <section className="mb-7">
        <h1 className="text-2xl font-semibold">Find your next opportunity</h1>
        <form
          className="mt-4 grid gap-3 rounded-lg border border-border bg-white p-3 sm:grid-cols-[1fr_1fr_auto]"
          onSubmit={handleSearch}
        >
          <Input
            aria-label="Keyword"
            id="job-keyword"
            onChange={(event) => setKeyword(event.target.value)}
            placeholder="Job title, company, or skill"
            value={keyword}
          />
          <Input
            aria-label="Location"
            id="job-location"
            onChange={(event) => setLocation(event.target.value)}
            placeholder="City or remote"
            value={location}
          />
          <button
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-5 py-2 text-sm font-medium text-white hover:bg-primary-hover"
            type="submit"
          >
            <Search size={16} aria-hidden="true" />
            Search
          </button>
        </form>
      </section>

      <div className="grid items-start gap-5 md:grid-cols-[240px_minmax(0,1fr)]">
        <Card className="p-5">
          <h2 className="text-base font-semibold">Filters</h2>
          <fieldset className="mt-5">
            <legend className="text-sm font-medium">Job type</legend>
            <div className="mt-3 space-y-3">
              {jobTypes.map(([value, label]) => (
                <label
                  className="flex items-center gap-2 text-sm text-muted"
                  key={value}
                >
                  <input
                    checked={selectedTypes.includes(value)}
                    className="h-4 w-4 accent-primary"
                    onChange={() => toggleJobType(value)}
                    type="checkbox"
                  />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>

          <label className="mt-6 block text-sm font-medium" htmlFor="experience">
            Experience
            <select
              className="mt-2 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm font-normal text-ink outline-none focus:border-[#F2C5A7] focus:ring-2 focus:ring-[#F2C5A7]/10"
              id="experience"
              onChange={(event) => setExperience(event.target.value)}
              value={experience}
            >
              <option value="any">Any experience</option>
              <option value="entry">0-2 years</option>
              <option value="mid">2-5 years</option>
              <option value="senior">5+ years</option>
            </select>
          </label>
        </Card>

        <section aria-live="polite">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-semibold">Open jobs</h2>
            {!loading && !error && (
              <span className="text-sm text-muted">
                {filteredJobs.length} {filteredJobs.length === 1 ? 'job' : 'jobs'}
              </span>
            )}
          </div>
          {loading && (
            <Card className="p-6 text-sm text-muted">Loading jobs...</Card>
          )}
          {error && (
            <Card className="p-6 text-sm text-[#9E2105]" role="alert">
              {error}
            </Card>
          )}
          {!loading && !error && filteredJobs.length === 0 && (
            <Card className="p-6 text-sm text-muted">
              No jobs match your search. Try changing your search or filters.
            </Card>
          )}
          {!loading && !error && filteredJobs.length > 0 && (
            <div className="space-y-4">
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
