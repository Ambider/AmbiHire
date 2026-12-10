import { useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  MapPin,
  Search,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import Input from '../../components/ui/Input.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { listJobs } from '../../services/jobs.js';

const jobTypes = [
  ['FULL_TIME', 'Full-time'],
  ['PART_TIME', 'Part-time'],
  ['INTERNSHIP', 'Internship'],
  ['REMOTE', 'Remote'],
];

const experienceOptions = [
  ['any', 'Any experience'],
  ['entry', '0-2 years'],
  ['mid', '2-5 years'],
  ['senior', '5+ years'],
];

function getSkills(job) {
  const skills = Array.isArray(job.skillsRequired)
    ? job.skillsRequired
    : String(job.skillsRequired || '').split(/[,\n]/);

  return [
    ...new Set(
      skills
        .filter((skill) => skill != null)
        .map((skill) => String(skill).trim())
        .filter(Boolean),
    ),
  ];
}

function matchesExperience(job, selectedRange) {
  if (selectedRange === 'any') return true;

  const experience = String(job.experienceRequired || '');
  const values = experience.match(/\d+/g);
  const min = values ? Number(values[0]) : 0;
  const max =
    values && values.length > 1
      ? Number(values[1])
      : /\+/.test(experience)
        ? Number.POSITIVE_INFINITY
        : min;

  if (selectedRange === 'entry') return min <= 2;
  if (selectedRange === 'mid') return max >= 2 && min <= 5;
  return max >= 5;
}

function formatPostedDate(value) {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? ''
    : new Intl.DateTimeFormat('en', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }).format(date);
}

function getCompanyInitials(name = '') {
  return (
    String(name)
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join('') || '?'
  );
}

function getJobTypeLabel(type) {
  return jobTypes.find(([value]) => value === type)?.[1] ||
    String(type || '').replace(/_/g, ' ');
}

function getTimestamp(value) {
  const timestamp = new Date(value || '').getTime();
  return Number.isNaN(timestamp) ? 0 : timestamp;
}

function JobCard({ job, saved, onToggleSaved }) {
  const skills = getSkills(job).slice(0, 5);
  const postedDate = formatPostedDate(job.createdAt);

  return (
    <Card className="candidate-jobs-card min-w-0 overflow-hidden rounded-2xl border-[#E5EBF0] bg-white p-4 shadow-[0_5px_18px_rgba(20,43,74,0.04)] sm:p-5">
      <div className="flex items-start gap-3 sm:gap-4">
        <div
          aria-hidden="true"
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#DDE8EF] bg-[#F0F6F8] text-sm font-bold text-[#264C67] sm:h-14 sm:w-14"
        >
          {getCompanyInitials(job.companyName)}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <Link
                className="break-words text-base font-semibold leading-6 text-[#142B4A] transition-colors hover:text-[#0F7F77] sm:text-lg"
                to={`/jobs/${job.id}`}
              >
                {job.title}
              </Link>
              <p className="mt-1 break-words text-sm font-medium text-[#52657A]">
                {job.companyName}
              </p>
            </div>
            <button
              aria-label={saved ? `Remove ${job.title} from saved jobs` : `Save ${job.title}`}
              aria-pressed={saved}
              className="candidate-jobs-bookmark inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E5EBF0] text-[#64748B] transition-colors hover:border-[#B9DCD7] hover:bg-[#F0F8F7] hover:text-[#0F7F77] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F9D91]"
              onClick={() => onToggleSaved(job.id)}
              type="button"
            >
              <Bookmark
                aria-hidden="true"
                className={saved ? 'fill-[#0F9D91] text-[#0F9D91]' : ''}
                size={18}
              />
            </button>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            {job.jobType && (
              <Badge className="!rounded-full !border !border-[#D5E9E7] !bg-[#F0F8F7] !px-2.5 !py-1 !text-xs !font-medium !text-[#176B66]">
                {getJobTypeLabel(job.jobType)}
              </Badge>
            )}
            {job.salaryRange && (
              <Badge className="!rounded-full !border !border-[#DCE7F4] !bg-[#F1F6FC] !px-2.5 !py-1 !text-xs !font-medium !text-[#355D91]">
                {job.salaryRange}
              </Badge>
            )}
          </div>

          <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm text-[#64748B]">
            {job.location && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin aria-hidden="true" className="shrink-0 text-[#0F7F77]" size={15} />
                {job.location}
              </span>
            )}
            {job.experienceRequired && (
              <span className="inline-flex items-center gap-1.5">
                <BriefcaseBusiness aria-hidden="true" className="shrink-0 text-[#0F7F77]" size={15} />
                {job.experienceRequired}
              </span>
            )}
            {postedDate && (
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays aria-hidden="true" className="shrink-0 text-[#0F7F77]" size={15} />
                Posted {postedDate}
              </span>
            )}
          </div>

          {skills.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {skills.map((skill) => (
                <Badge
                  className="!rounded-full !border !border-[#E5EBF0] !bg-[#F8FAFC] !px-2.5 !py-1 !text-xs !font-medium !text-[#52657A]"
                  key={skill}
                >
                  {skill}
                </Badge>
              ))}
            </div>
          )}

          <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-[#EDF1F4] pt-4">
            <Link
              className="inline-flex min-h-10 items-center justify-center rounded-xl border border-[#D7E2EA] px-4 py-2 text-sm font-semibold text-[#35516A] transition hover:border-[#B9DCD7] hover:bg-[#F5FAF9] hover:text-[#0F7F77] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F9D91]"
              to={`/jobs/${job.id}`}
            >
              View Details
            </Link>
            <Link
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-[#0F9D91] px-4 py-2 text-sm font-semibold text-white transition duration-200 hover:-translate-y-0.5 hover:bg-[#0D8B81] active:translate-y-0 active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#142B4A]"
              to={`/jobs/${job.id}`}
            >
              Apply Now
            </Link>
          </div>
        </div>
      </div>
    </Card>
  );
}

function JobCardSkeleton() {
  return (
    <Card
      aria-hidden="true"
      className="space-y-4 rounded-2xl border-[#E5EBF0] p-5"
    >
      <div className="flex gap-4">
        <div className="h-14 w-14 shrink-0 rounded-xl bg-[#EDF2F5] motion-safe:animate-pulse" />
        <div className="flex-1 space-y-3">
          <div className="h-5 w-2/3 rounded bg-[#EDF2F5] motion-safe:animate-pulse" />
          <div className="h-4 w-1/3 rounded bg-[#F2F5F7] motion-safe:animate-pulse" />
        </div>
      </div>
      <div className="h-4 w-full rounded bg-[#F2F5F7] motion-safe:animate-pulse" />
      <div className="h-4 w-3/4 rounded bg-[#F2F5F7] motion-safe:animate-pulse" />
    </Card>
  );
}

export default function CandidateJobsPage() {
  const { user } = useAuth();
  const savedJobsKey = `ambihire.savedJobs.${user?.id || 'candidate'}`;
  const [keyword, setKeyword] = useState('');
  const [location, setLocation] = useState('');
  const [query, setQuery] = useState({ keyword: '', location: '' });
  const [selectedTypes, setSelectedTypes] = useState([]);
  const [selectedLocations, setSelectedLocations] = useState([]);
  const [selectedSkills, setSelectedSkills] = useState([]);
  const [experience, setExperience] = useState('any');
  const [sortOrder, setSortOrder] = useState('newest');
  const [jobs, setJobs] = useState([]);
  const [savedJobIds, setSavedJobIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [error, setError] = useState('');
  const [savedJobsError, setSavedJobsError] = useState('');
  const [savedJobsMessage, setSavedJobsMessage] = useState('');

  const apiType = selectedTypes.length === 1 ? selectedTypes[0] : undefined;

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(savedJobsKey) || '[]');
      if (!Array.isArray(saved)) {
        throw new Error('Saved-job data is invalid.');
      }
      setSavedJobIds(saved.map(String));
      setSavedJobsError('');
    } catch {
      setSavedJobIds([]);
      setSavedJobsError('Saved jobs could not be loaded from this browser.');
    }
  }, [savedJobsKey]);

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

  const skillCounts = useMemo(() => {
    const counts = new Map();
    jobs.forEach((job) => {
      getSkills(job).forEach((skill) => {
        const key = skill.toLowerCase();
        const existing = counts.get(key);
        counts.set(key, {
          label: existing?.label || skill,
          count: (existing?.count || 0) + 1,
        });
      });
    });
    return counts;
  }, [jobs]);

  const skillOptions = useMemo(() => {
    const options = [...skillCounts.values()]
      .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
      .map(({ label }) => label);
    selectedSkills.forEach((skill) => {
      if (!options.some((option) => option.toLowerCase() === skill.toLowerCase())) {
        options.push(skill);
      }
    });
    return options;
  }, [skillCounts, selectedSkills]);

  const popularSkills = skillOptions.slice(0, 5);

  const locationOptions = useMemo(() => {
    const options = [...new Set(jobs.map((job) => String(job.location || '').trim()).filter(Boolean))]
      .sort((a, b) => a.localeCompare(b));
    selectedLocations.forEach((selectedLocation) => {
      if (!options.includes(selectedLocation)) options.push(selectedLocation);
    });
    return options;
  }, [jobs, selectedLocations]);

  const filteredJobs = useMemo(() => {
    const matches = jobs.filter((job) => {
      const skills = getSkills(job).map((skill) => skill.toLowerCase());
      return (
        (!selectedTypes.length || selectedTypes.includes(job.jobType)) &&
        (!selectedLocations.length ||
          selectedLocations.includes(String(job.location || '').trim())) &&
        (!selectedSkills.length ||
          selectedSkills.some((skill) => skills.includes(skill.toLowerCase()))) &&
        matchesExperience(job, experience)
      );
    });

    return matches.sort((a, b) =>
      sortOrder === 'newest'
        ? getTimestamp(b.createdAt) - getTimestamp(a.createdAt)
        : getTimestamp(a.createdAt) - getTimestamp(b.createdAt),
    );
  }, [experience, jobs, selectedLocations, selectedSkills, selectedTypes, sortOrder]);

  const activeFilterCount =
    selectedTypes.length +
    selectedLocations.length +
    selectedSkills.length +
    Number(experience !== 'any') +
    Number(Boolean(query.keyword || query.location));

  function toggleSelection(value, setter) {
    setter((current) =>
      current.includes(value)
        ? current.filter((selected) => selected !== value)
        : [...current, value],
    );
  }

  function handleSearch(event) {
    event.preventDefault();
    setQuery({ keyword: keyword.trim(), location: location.trim() });
  }

  function selectPopularSkill(skill) {
    setKeyword(skill);
    setQuery({ keyword: skill, location: location.trim() });
  }

  function clearAllFilters() {
    setKeyword('');
    setLocation('');
    setQuery({ keyword: '', location: '' });
    setSelectedTypes([]);
    setSelectedLocations([]);
    setSelectedSkills([]);
    setExperience('any');
    setSortOrder('newest');
  }

  function toggleSavedJob(jobId) {
    const id = String(jobId);
    const nextSavedIds = savedJobIds.includes(id)
      ? savedJobIds.filter((savedId) => savedId !== id)
      : [...savedJobIds, id];

    try {
      localStorage.setItem(savedJobsKey, JSON.stringify(nextSavedIds));
      setSavedJobIds(nextSavedIds);
      setSavedJobsError('');
      setSavedJobsMessage(
        nextSavedIds.includes(id) ? 'Job saved in this browser.' : 'Job removed from saved jobs.',
      );
    } catch {
      setSavedJobsError('Unable to save this job in your browser.');
      setSavedJobsMessage('');
    }
  }

  return (
    <div className="candidate-jobs-page mx-auto max-w-6xl space-y-6">
      <section className="candidate-jobs-hero relative overflow-hidden rounded-[26px] border border-[#E2EBEF] p-5 shadow-[0_12px_34px_rgba(20,43,74,0.07)] sm:p-7 lg:p-8">
        <div className="relative z-10 max-w-3xl">
          <p className="inline-flex items-center gap-2 rounded-full border border-[#D3E7E4] bg-white/80 px-3 py-1 text-xs font-semibold uppercase tracking-[0.12em] text-[#0F7F77]">
            <Sparkles aria-hidden="true" size={14} />
            Find your next step
          </p>
          <h1 className="mt-4 text-3xl font-semibold tracking-tight text-[#142B4A] sm:text-4xl">
            Find your next opportunity
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[#52657A] sm:text-base">
            Explore roles that match your skills, experience, and the way you want to work.
          </p>
          <form
            className="mt-6 grid gap-3 rounded-2xl border border-white/80 bg-white p-3 shadow-[0_8px_24px_rgba(20,43,74,0.08)] sm:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)_auto] sm:p-3.5"
            onSubmit={handleSearch}
          >
            <Input
              aria-label="Job title, company, or skills"
              autoComplete="off"
              id="candidate-job-keyword"
              onChange={(event) => setKeyword(event.target.value)}
              placeholder="Job title, company, or skills"
              value={keyword}
            />
            <Input
              aria-label="Location or remote"
              autoComplete="off"
              id="candidate-job-location"
              onChange={(event) => setLocation(event.target.value)}
              placeholder="City or remote"
              value={location}
            />
            <Button
              className="inline-flex min-h-10 items-center justify-center gap-2 !rounded-xl !bg-[#0F9D91] !px-5 !font-semibold !text-white transition duration-200 hover:-translate-y-0.5 hover:!bg-[#0D8B81] active:translate-y-0 active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#142B4A]"
              type="submit"
            >
              <Search aria-hidden="true" size={16} />
              Search Jobs
            </Button>
          </form>

          {popularSkills.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="mr-1 text-xs font-medium text-[#64748B]">
                Popular skills
              </span>
              {popularSkills.map((skill) => (
                <button
                  className="rounded-full border border-[#DCE7EC] bg-white/75 px-3 py-1 text-xs font-medium text-[#52657A] transition-colors hover:border-[#B9DCD7] hover:bg-white hover:text-[#0F7F77] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F9D91]"
                  key={skill}
                  onClick={() => selectPopularSkill(skill)}
                  type="button"
                >
                  {skill}
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      <div className="flex items-center justify-between gap-3 lg:hidden">
        <Button
          aria-expanded={filtersOpen}
          aria-controls="candidate-job-filters"
          className="inline-flex min-h-10 items-center gap-2 !rounded-xl !border !border-[#DCE5EB] !bg-white !font-semibold !text-[#35516A] hover:!bg-[#F8FAFC]"
          onClick={() => setFiltersOpen((open) => !open)}
          type="button"
          variant="secondary"
        >
          <SlidersHorizontal aria-hidden="true" size={16} />
          Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
        </Button>
        <label className="flex items-center gap-2 text-sm font-medium text-[#52657A]" htmlFor="mobile-job-sort">
          Sort
          <select
            className="rounded-xl border border-[#DCE5EB] bg-white px-3 py-2 text-sm text-[#253449] outline-none focus:border-[#0F9D91] focus:ring-2 focus:ring-[#0F9D91]/10"
            id="mobile-job-sort"
            onChange={(event) => setSortOrder(event.target.value)}
            value={sortOrder}
          >
            <option value="newest">Newest</option>
            <option value="oldest">Oldest</option>
          </select>
        </label>
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[260px_minmax(0,1fr)]">
        <aside
          className={`${filtersOpen ? 'block' : 'hidden'} lg:block`}
          id="candidate-job-filters"
        >
          <Card className="rounded-2xl border-[#E5EBF0] p-5 shadow-[0_5px_18px_rgba(20,43,74,0.04)]">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#0F7F77]">
                  Refine results
                </p>
                <h2 className="mt-1 text-base font-semibold text-[#253449]">
                  Filters
                </h2>
              </div>
              <button
                className="text-xs font-semibold text-[#0F7F77] transition-colors hover:text-[#0B6F68] disabled:cursor-not-allowed disabled:text-[#94A3B8]"
                disabled={activeFilterCount === 0}
                onClick={clearAllFilters}
                type="button"
              >
                Clear all
              </button>
            </div>

            <label
              className="mt-5 block text-sm font-semibold text-[#253449]"
              htmlFor="candidate-job-experience"
            >
              Experience level
              <select
                className="mt-2 w-full rounded-xl border border-[#D9E1E9] bg-white px-3 py-2.5 text-sm font-normal text-[#253449] outline-none transition focus:border-[#0F9D91] focus:ring-2 focus:ring-[#0F9D91]/10"
                id="candidate-job-experience"
                onChange={(event) => setExperience(event.target.value)}
                value={experience}
              >
                {experienceOptions.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>

            <fieldset className="mt-5 border-t border-[#EDF1F4] pt-4">
              <legend className="text-sm font-semibold text-[#253449]">
                Job type
              </legend>
              <div className="mt-3 space-y-3">
                {jobTypes.map(([value, label]) => (
                  <label
                    className="flex cursor-pointer items-center gap-2.5 text-sm text-[#52657A]"
                    key={value}
                  >
                    <input
                      checked={selectedTypes.includes(value)}
                      className="h-4 w-4 rounded border-[#CBD5E1] accent-[#0F9D91] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F9D91]"
                      onChange={() => toggleSelection(value, setSelectedTypes)}
                      type="checkbox"
                    />
                    {label}
                  </label>
                ))}
              </div>
            </fieldset>

            <fieldset className="mt-5 border-t border-[#EDF1F4] pt-4">
              <legend className="text-sm font-semibold text-[#253449]">
                Location
              </legend>
              {locationOptions.length > 0 ? (
                <div className="mt-3 max-h-40 space-y-3 overflow-y-auto pr-1">
                  {locationOptions.map((option) => (
                    <label
                      className="flex cursor-pointer items-center gap-2.5 text-sm text-[#52657A]"
                      key={option}
                    >
                      <input
                        checked={selectedLocations.includes(option)}
                        className="h-4 w-4 accent-[#0F9D91] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F9D91]"
                        onChange={() =>
                          toggleSelection(option, setSelectedLocations)
                        }
                        type="checkbox"
                      />
                      <span className="break-words">{option}</span>
                    </label>
                  ))}
                </div>
              ) : (
                <p className="mt-2 text-xs leading-5 text-[#64748B]">
                  Location filters will appear when listings include location data.
                </p>
              )}
            </fieldset>

            <fieldset className="mt-5 border-t border-[#EDF1F4] pt-4">
              <legend className="text-sm font-semibold text-[#253449]">
                Skills
              </legend>
              {skillOptions.length > 0 ? (
                <div className="mt-3 max-h-48 space-y-3 overflow-y-auto pr-1">
                  {skillOptions.map((skill) => (
                    <label
                      className="flex cursor-pointer items-center gap-2.5 text-sm text-[#52657A]"
                      key={skill}
                    >
                      <input
                        checked={selectedSkills.includes(skill)}
                        className="h-4 w-4 accent-[#0F9D91] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F9D91]"
                        onChange={() => toggleSelection(skill, setSelectedSkills)}
                        type="checkbox"
                      />
                      <span className="break-words">{skill}</span>
                    </label>
                  ))}
                </div>
              ) : (
                <p className="mt-2 text-xs leading-5 text-[#64748B]">
                  Skills filters will appear when listings include skills data.
                </p>
              )}
            </fieldset>

            <p className="mt-5 border-t border-[#EDF1F4] pt-4 text-xs leading-5 text-[#64748B]">
              Saved jobs are stored in this browser and are not synced to an account.
            </p>
          </Card>
        </aside>

        <section aria-live="polite" className="min-w-0">
          <div className="mb-4 hidden items-center justify-between gap-4 lg:flex">
            <div>
              <h2 className="text-lg font-semibold tracking-tight text-[#253449]">
                Open jobs
              </h2>
              {!loading && !error && (
                <p className="mt-1 text-sm text-[#64748B]">
                  {filteredJobs.length} {filteredJobs.length === 1 ? 'role' : 'roles'} matching your search
                </p>
              )}
            </div>
            <label className="flex items-center gap-2 text-sm font-medium text-[#52657A]" htmlFor="desktop-job-sort">
              Sort by
              <select
                className="rounded-xl border border-[#DCE5EB] bg-white px-3 py-2 text-sm text-[#253449] outline-none focus:border-[#0F9D91] focus:ring-2 focus:ring-[#0F9D91]/10"
                id="desktop-job-sort"
                onChange={(event) => setSortOrder(event.target.value)}
                value={sortOrder}
              >
                <option value="newest">Newest</option>
                <option value="oldest">Oldest</option>
              </select>
            </label>
          </div>

          <div className="mb-4 flex items-center justify-between gap-3 lg:hidden">
            <div>
              <h2 className="text-lg font-semibold tracking-tight text-[#253449]">
                Open jobs
              </h2>
              {!loading && !error && (
                <p className="mt-1 text-sm text-[#64748B]">
                  {filteredJobs.length} {filteredJobs.length === 1 ? 'role' : 'roles'} found
                </p>
              )}
            </div>
          </div>

          {savedJobsMessage && (
            <p
              className="mb-3 rounded-xl border border-[#B8E5D2] bg-[#F0FAF5] px-3 py-2 text-sm font-medium text-[#176B47]"
              role="status"
            >
              {savedJobsMessage}
            </p>
          )}
          {savedJobsError && (
            <p
              className="mb-3 rounded-xl border border-[#FECACA] bg-[#FEF7F7] px-3 py-2 text-sm text-[#991B1B]"
              role="alert"
            >
              {savedJobsError}
            </p>
          )}

          {loading && (
            <div aria-label="Loading jobs" className="space-y-4" role="status">
              <span className="sr-only">Loading jobs...</span>
              {Array.from({ length: 3 }, (_, index) => (
                <JobCardSkeleton key={index} />
              ))}
            </div>
          )}

          {!loading && error && (
            <Card className="rounded-2xl border-[#FECACA] bg-[#FEF7F7] p-5" role="alert">
              <p className="text-sm text-[#991B1B]">{error}</p>
              <button
                className="mt-3 text-sm font-semibold text-[#0F7F77] hover:text-[#0B6F68]"
                onClick={() => setQuery((current) => ({ ...current }))}
                type="button"
              >
                Try again
              </button>
            </Card>
          )}

          {!loading && !error && filteredJobs.length === 0 && (
            <Card className="flex flex-col items-center rounded-2xl border-dashed border-[#D7E2EA] bg-white px-5 py-12 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#EAF5F4] text-[#0F7F77]">
                <Search aria-hidden="true" size={21} />
              </span>
              <h3 className="mt-4 text-base font-semibold text-[#253449]">
                No jobs match those filters
              </h3>
              <p className="mt-1 max-w-md text-sm leading-6 text-[#64748B]">
                Try a different keyword or location, or clear some filters to see more opportunities.
              </p>
              <Button
                className="mt-5 !rounded-xl !bg-[#142B4A] !font-semibold !text-white hover:!bg-[#1D3D62]"
                onClick={clearAllFilters}
                type="button"
              >
                Clear all filters
              </Button>
            </Card>
          )}

          {!loading && !error && filteredJobs.length > 0 && (
            <div className="space-y-4">
              {filteredJobs.map((job) => (
                <JobCard
                  job={job}
                  key={job.id}
                  onToggleSaved={toggleSavedJob}
                  saved={savedJobIds.includes(String(job.id))}
                />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
