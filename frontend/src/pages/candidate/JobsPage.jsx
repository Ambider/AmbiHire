import { useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  MapPin,
  Search,
  SlidersHorizontal,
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
    <Card className="candidate-jobs-card min-w-0 overflow-hidden rounded-2xl border-[#E8E2DC] bg-white p-4 shadow-[0_5px_18px_rgba(38,33,30,0.04)] sm:p-5">
      <div className="flex items-start gap-3 sm:gap-4">
        <div
          aria-hidden="true"
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#E8E2DC] bg-[#F4F1EE] text-sm font-bold text-[#26211E] sm:h-14 sm:w-14"
        >
          {getCompanyInitials(job.companyName)}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <Link
                className="break-words text-base font-semibold leading-6 text-[#26211E] transition-colors hover:text-[#A93E06] sm:text-lg"
                to={`/jobs/${job.id}`}
              >
                {job.title}
              </Link>
              <p className="mt-1 break-words text-sm font-medium text-[#665C56]">
                {job.companyName}
              </p>
            </div>
            <button
              aria-label={saved ? `Remove ${job.title} from saved jobs` : `Save ${job.title}`}
              aria-pressed={saved}
              className="candidate-jobs-bookmark inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E8E2DC] text-[#665C56] transition-colors hover:border-[#E8E2DC] hover:bg-[#FDF1E8] hover:text-[#A93E06] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F2C5A7]"
              onClick={() => onToggleSaved(job.id)}
              type="button"
            >
              <Bookmark
                aria-hidden="true"
                className={saved ? 'fill-[#CC4E0B] text-[#CC4E0B]' : ''}
                size={18}
              />
            </button>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            {job.jobType && (
              <Badge className="!rounded-full !border !border-[#E8E2DC] !bg-[#F4F1EE] !px-2.5 !py-1 !text-xs !font-medium !text-[#CC4E0B]">
                {getJobTypeLabel(job.jobType)}
              </Badge>
            )}
            {job.salaryRange && (
              <Badge className="!rounded-full !border !border-[#E8E2DC] !bg-[#F4F1EE] !px-2.5 !py-1 !text-xs !font-medium !text-[#26211E]">
                {job.salaryRange}
              </Badge>
            )}
          </div>

          <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm text-[#665C56]">
            {job.location && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin aria-hidden="true" className="shrink-0 text-[#CC4E0B]" size={15} />
                {job.location}
              </span>
            )}
            {job.experienceRequired && (
              <span className="inline-flex items-center gap-1.5">
                <BriefcaseBusiness aria-hidden="true" className="shrink-0 text-[#CC4E0B]" size={15} />
                {job.experienceRequired}
              </span>
            )}
            {postedDate && (
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays aria-hidden="true" className="shrink-0 text-[#CC4E0B]" size={15} />
                Posted {postedDate}
              </span>
            )}
          </div>

          {skills.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {skills.map((skill) => (
                <Badge
                  className="!rounded-full !border !border-[#E8E2DC] !bg-[#F4F1EE] !px-2.5 !py-1 !text-xs !font-medium !text-[#665C56]"
                  key={skill}
                >
                  {skill}
                </Badge>
              ))}
            </div>
          )}

          <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-[#E8E2DC] pt-4">
            <Link
              className="inline-flex min-h-10 items-center justify-center rounded-xl border border-[#E8E2DC] px-4 py-2 text-sm font-semibold text-[#26211E] transition hover:border-[#E8E2DC] hover:bg-[#FDF1E8] hover:text-[#A93E06] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F2C5A7]"
              to={`/jobs/${job.id}`}
            >
              View Details
            </Link>
            <Link
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-[#CC4E0B] px-4 py-2 text-sm font-semibold text-white transition duration-200 hover:-translate-y-0.5 hover:bg-[#A93E06] active:translate-y-0 active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F2C5A7]"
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
      className="space-y-4 rounded-2xl border-[#E8E2DC] p-5"
    >
      <div className="flex gap-4">
        <div className="h-14 w-14 shrink-0 rounded-xl bg-[#F4F1EE] motion-safe:animate-pulse" />
        <div className="flex-1 space-y-3">
          <div className="h-5 w-2/3 rounded bg-[#F4F1EE] motion-safe:animate-pulse" />
          <div className="h-4 w-1/3 rounded bg-[#F4F1EE] motion-safe:animate-pulse" />
        </div>
      </div>
      <div className="h-4 w-full rounded bg-[#F4F1EE] motion-safe:animate-pulse" />
      <div className="h-4 w-3/4 rounded bg-[#F4F1EE] motion-safe:animate-pulse" />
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
      <section className="candidate-jobs-hero relative overflow-hidden rounded-[26px] border border-[#E8E2DC] p-5 shadow-[0_12px_34px_rgba(38,33,30,0.07)] sm:p-7 lg:p-8">
        <div className="relative z-10 max-w-3xl">
          <h1 className="text-3xl font-semibold tracking-tight text-[#26211E] sm:text-4xl">
            Find your next opportunity
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[#665C56] sm:text-base">
            Explore roles that match your skills, experience, and the way you want to work.
          </p>
          <form
            className="mt-6 grid gap-3 rounded-2xl border border-white/80 bg-white p-3 shadow-[0_8px_24px_rgba(38,33,30,0.08)] sm:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)_auto] sm:p-3.5"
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
              className="inline-flex min-h-10 items-center justify-center gap-2 !rounded-xl !bg-[#CC4E0B] !px-5 !font-semibold !text-white transition duration-200 hover:-translate-y-0.5 hover:!bg-[#A93E06] active:translate-y-0 active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F2C5A7]"
              type="submit"
            >
              <Search aria-hidden="true" size={16} />
              Search Jobs
            </Button>
          </form>

          {popularSkills.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="mr-1 text-xs font-medium text-[#665C56]">
                Popular skills
              </span>
              {popularSkills.map((skill) => (
                <button
                  className="rounded-full border border-[#E8E2DC] bg-white/75 px-3 py-1 text-xs font-medium text-[#665C56] transition-colors hover:border-[#E8E2DC] hover:bg-white hover:text-[#A93E06] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F2C5A7]"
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
          className="inline-flex min-h-10 items-center gap-2 !rounded-xl !border !border-[#E8E2DC] !bg-white !font-semibold !text-[#26211E] hover:!bg-[#F4F1EE]"
          onClick={() => setFiltersOpen((open) => !open)}
          type="button"
          variant="secondary"
        >
          <SlidersHorizontal aria-hidden="true" size={16} />
          Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
        </Button>
        <label className="flex items-center gap-2 text-sm font-medium text-[#665C56]" htmlFor="mobile-job-sort">
          Sort
          <select
            className="rounded-xl border border-[#E8E2DC] bg-white px-3 py-2 text-sm text-[#26211E] outline-none focus:border-[#F2C5A7] focus:ring-2 focus:ring-[#F2C5A7]/10"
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
          <Card className="rounded-2xl border-[#E8E2DC] p-5 shadow-[0_5px_18px_rgba(38,33,30,0.04)]">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#CC4E0B]">
                  Refine results
                </p>
                <h2 className="mt-1 text-base font-semibold text-[#26211E]">
                  Filters
                </h2>
              </div>
              <button
                className="text-xs font-semibold text-[#CC4E0B] transition-colors hover:text-[#A93E06] disabled:cursor-not-allowed disabled:text-[#91867F]"
                disabled={activeFilterCount === 0}
                onClick={clearAllFilters}
                type="button"
              >
                Clear all
              </button>
            </div>

            <label
              className="mt-5 block text-sm font-semibold text-[#26211E]"
              htmlFor="candidate-job-experience"
            >
              Experience level
              <select
                className="mt-2 w-full rounded-xl border border-[#E8E2DC] bg-white px-3 py-2.5 text-sm font-normal text-[#26211E] outline-none transition focus:border-[#F2C5A7] focus:ring-2 focus:ring-[#F2C5A7]/10"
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

            <fieldset className="mt-5 border-t border-[#E8E2DC] pt-4">
              <legend className="text-sm font-semibold text-[#26211E]">
                Job type
              </legend>
              <div className="mt-3 space-y-3">
                {jobTypes.map(([value, label]) => (
                  <label
                    className="flex cursor-pointer items-center gap-2.5 text-sm text-[#665C56]"
                    key={value}
                  >
                    <input
                      checked={selectedTypes.includes(value)}
                      className="h-4 w-4 rounded border-[#91867F] accent-[#CC4E0B] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F2C5A7]"
                      onChange={() => toggleSelection(value, setSelectedTypes)}
                      type="checkbox"
                    />
                    {label}
                  </label>
                ))}
              </div>
            </fieldset>

            <fieldset className="mt-5 border-t border-[#E8E2DC] pt-4">
              <legend className="text-sm font-semibold text-[#26211E]">
                Location
              </legend>
              {locationOptions.length > 0 ? (
                <div className="mt-3 max-h-40 space-y-3 overflow-y-auto pr-1">
                  {locationOptions.map((option) => (
                    <label
                      className="flex cursor-pointer items-center gap-2.5 text-sm text-[#665C56]"
                      key={option}
                    >
                      <input
                        checked={selectedLocations.includes(option)}
                        className="h-4 w-4 accent-[#CC4E0B] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F2C5A7]"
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
                <p className="mt-2 text-xs leading-5 text-[#665C56]">
                  Location filters will appear when listings include location data.
                </p>
              )}
            </fieldset>

            <fieldset className="mt-5 border-t border-[#E8E2DC] pt-4">
              <legend className="text-sm font-semibold text-[#26211E]">
                Skills
              </legend>
              {skillOptions.length > 0 ? (
                <div className="mt-3 max-h-48 space-y-3 overflow-y-auto pr-1">
                  {skillOptions.map((skill) => (
                    <label
                      className="flex cursor-pointer items-center gap-2.5 text-sm text-[#665C56]"
                      key={skill}
                    >
                      <input
                        checked={selectedSkills.includes(skill)}
                        className="h-4 w-4 accent-[#CC4E0B] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F2C5A7]"
                        onChange={() => toggleSelection(skill, setSelectedSkills)}
                        type="checkbox"
                      />
                      <span className="break-words">{skill}</span>
                    </label>
                  ))}
                </div>
              ) : (
                <p className="mt-2 text-xs leading-5 text-[#665C56]">
                  Skills filters will appear when listings include skills data.
                </p>
              )}
            </fieldset>

            <p className="mt-5 border-t border-[#E8E2DC] pt-4 text-xs leading-5 text-[#665C56]">
              Saved jobs are stored in this browser and are not synced to an account.
            </p>
          </Card>
        </aside>

        <section aria-live="polite" className="min-w-0">
          <div className="mb-4 hidden items-center justify-between gap-4 lg:flex">
            <div>
              <h2 className="text-lg font-semibold tracking-tight text-[#26211E]">
                Open jobs
              </h2>
              {!loading && !error && (
                <p className="mt-1 text-sm text-[#665C56]">
                  {filteredJobs.length} {filteredJobs.length === 1 ? 'role' : 'roles'} matching your search
                </p>
              )}
            </div>
            <label className="flex items-center gap-2 text-sm font-medium text-[#665C56]" htmlFor="desktop-job-sort">
              Sort by
              <select
                className="rounded-xl border border-[#E8E2DC] bg-white px-3 py-2 text-sm text-[#26211E] outline-none focus:border-[#F2C5A7] focus:ring-2 focus:ring-[#F2C5A7]/10"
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
              <h2 className="text-lg font-semibold tracking-tight text-[#26211E]">
                Open jobs
              </h2>
              {!loading && !error && (
                <p className="mt-1 text-sm text-[#665C56]">
                  {filteredJobs.length} {filteredJobs.length === 1 ? 'role' : 'roles'} found
                </p>
              )}
            </div>
          </div>

          {savedJobsMessage && (
            <p
              className="mb-3 rounded-xl border border-[#FDF1E8] bg-[#F4F1EE] px-3 py-2 text-sm font-medium text-[#CC4E0B]"
              role="status"
            >
              {savedJobsMessage}
            </p>
          )}
          {savedJobsError && (
            <p
              className="mb-3 rounded-xl border border-[#F2C5A7] bg-[#FCEEEB] px-3 py-2 text-sm text-[#9E2105]"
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
            <Card className="rounded-2xl border-[#F2C5A7] bg-[#FCEEEB] p-5" role="alert">
              <p className="text-sm text-[#9E2105]">{error}</p>
              <button
                className="mt-3 text-sm font-semibold text-[#CC4E0B] hover:text-[#A93E06]"
                onClick={() => setQuery((current) => ({ ...current }))}
                type="button"
              >
                Try again
              </button>
            </Card>
          )}

          {!loading && !error && filteredJobs.length === 0 && (
            <Card className="flex flex-col items-center rounded-2xl border-dashed border-[#E8E2DC] bg-white px-5 py-12 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#FDF1E8] text-[#CC4E0B]">
                <Search aria-hidden="true" size={21} />
              </span>
              <h3 className="mt-4 text-base font-semibold text-[#26211E]">
                No jobs match those filters
              </h3>
              <p className="mt-1 max-w-md text-sm leading-6 text-[#665C56]">
                Try a different keyword or location, or clear some filters to see more opportunities.
              </p>
              <Button
                className="mt-5 !rounded-xl !bg-[#CC4E0B] !font-semibold !text-white hover:!bg-[#A93E06]"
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
