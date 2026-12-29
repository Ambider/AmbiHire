import { useEffect, useMemo, useState } from 'react';
import {
  BriefcaseBusiness,
  MapPin,
  Search,
  UsersRound,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import Badge from '../../components/ui/Badge.jsx';
import Card from '../../components/ui/Card.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { getRecruiterJobs, updateJobStatus } from '../../services/jobs.js';

const jobTypeLabels = {
  FULL_TIME: 'Full-time',
  PART_TIME: 'Part-time',
  INTERNSHIP: 'Internship',
  REMOTE: 'Remote',
};

function getApplicantCount(job) {
  const count = job.applicantsCount ?? job.applicantCount;
  if (count === null || count === undefined || count === '') return null;
  return Number.isFinite(Number(count)) ? Number(count) : null;
}

export default function RecruiterJobsPage() {
  const { user } = useAuth();
  const [jobs, setJobs] = useState([]);
  const [jobsLoaded, setJobsLoaded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState('');
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');

  useEffect(() => {
    let active = true;
    getRecruiterJobs(user.id)
      .then((items) => {
        if (active) {
          setJobs(items);
          setJobsLoaded(true);
        }
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || 'Unable to load your jobs.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user.id]);

  const visibleJobs = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return jobs.filter((job) => {
      const matchesQuery =
        !normalizedQuery ||
        [job.title, job.companyName, job.location, job.skillsRequired]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(normalizedQuery));
      const matchesStatus =
        statusFilter === 'ALL' || String(job.status).toUpperCase() === statusFilter;
      const matchesType = typeFilter === 'ALL' || job.jobType === typeFilter;
      return matchesQuery && matchesStatus && matchesType;
    });
  }, [jobs, query, statusFilter, typeFilter]);

  async function toggleStatus(job) {
    const nextStatus = job.status === 'OPEN' ? 'CLOSED' : 'OPEN';
    setUpdatingId(String(job.id));
    setError('');
    try {
      await updateJobStatus(String(job.id), nextStatus, user.id);
      setJobs((current) =>
        current.map((item) =>
          item.id === job.id ? { ...item, status: nextStatus } : item,
        ),
      );
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.message);
    } finally {
      setUpdatingId('');
    }
  }

  return (
    <div className="recruiter-page space-y-6">
      <header className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-semibold text-[#CC4E0B]">Hiring workspace</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-[#26211E]">
            Manage jobs
          </h1>
          <p className="mt-2 text-sm text-[#665C56]">
            Keep your listings current and follow candidate activity.
          </p>
        </div>
        <Link
          className="inline-flex min-h-11 items-center justify-center rounded-xl bg-[#CC4E0B] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#A93E06] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F2C5A7]"
          to="/recruiter/jobs/new"
        >
          Post a Job
        </Link>
      </header>

      <section aria-label="Job listing summary" className="grid gap-3 sm:grid-cols-3">
        {[
          ['All listings', jobs.length],
          ['Open', jobs.filter((job) => job.status === 'OPEN').length],
          ['Closed', jobs.filter((job) => job.status === 'CLOSED').length],
        ].map(([label, count]) => (
          <Card className="rounded-2xl border-[#E8E2DC] px-5 py-4" key={label}>
            <p className="text-xs font-medium uppercase tracking-wide text-[#665C56]">{label}</p>
            <p className="mt-2 text-2xl font-semibold text-[#26211E]">
              {jobsLoaded ? count : '—'}
            </p>
          </Card>
        ))}
      </section>

      {error && (
        <Card className="border-[#F2C5A7] bg-[#FCEEEB] p-4 text-sm text-[#9E2105]" role="alert">
          {error}
        </Card>
      )}

      <Card className="rounded-2xl border-[#E8E2DC] p-4 sm:p-5">
        <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_180px_180px]">
          <label className="relative block">
            <span className="sr-only">Search jobs</span>
            <Search aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-[#91867F]" size={17} />
            <input
              className="min-h-11 w-full rounded-xl border border-[#E8E2DC] bg-white pl-10 pr-3 text-sm text-[#26211E] outline-none transition placeholder:text-[#91867F] focus:border-[#F2C5A7] focus:ring-4 focus:ring-[#F2C5A7]/10"
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search title, location or skills"
              type="search"
              value={query}
            />
          </label>
          <label className="block">
            <span className="sr-only">Filter by status</span>
            <select
              className="min-h-11 w-full rounded-xl border border-[#E8E2DC] bg-white px-3 text-sm text-[#26211E] outline-none focus:border-[#F2C5A7] focus:ring-4 focus:ring-[#F2C5A7]/10"
              onChange={(event) => setStatusFilter(event.target.value)}
              value={statusFilter}
            >
              <option value="ALL">All statuses</option>
              <option value="OPEN">Open</option>
              <option value="CLOSED">Closed</option>
            </select>
          </label>
          <label className="block">
            <span className="sr-only">Filter by job type</span>
            <select
              className="min-h-11 w-full rounded-xl border border-[#E8E2DC] bg-white px-3 text-sm text-[#26211E] outline-none focus:border-[#F2C5A7] focus:ring-4 focus:ring-[#F2C5A7]/10"
              onChange={(event) => setTypeFilter(event.target.value)}
              value={typeFilter}
            >
              <option value="ALL">All job types</option>
              {Object.entries(jobTypeLabels).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </label>
        </div>
        {(query || statusFilter !== 'ALL' || typeFilter !== 'ALL') && (
          <button
            className="mt-3 text-sm font-semibold text-[#CC4E0B] hover:text-[#A93E06]"
            onClick={() => {
              setQuery('');
              setStatusFilter('ALL');
              setTypeFilter('ALL');
            }}
            type="button"
          >
            Clear filters
          </button>
        )}
      </Card>

      {loading ? (
        <Card className="rounded-2xl border-[#E8E2DC] p-6 text-sm text-[#665C56]" role="status">
          Loading your job listings…
        </Card>
      ) : !jobsLoaded ? (
        <Card className="rounded-2xl border-[#E8E2DC] p-6 text-sm text-[#665C56]">
          Your job listings could not be displayed. Use the error above to diagnose the request, then refresh to retry.
        </Card>
      ) : jobs.length === 0 ? (
        <Card className="flex flex-col items-center rounded-2xl border-dashed border-[#E8E2DC] px-5 py-12 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FDF1E8] text-[#CC4E0B]">
            <BriefcaseBusiness aria-hidden="true" size={24} />
          </span>
          <h2 className="mt-4 font-semibold text-[#26211E]">No job listings yet</h2>
          <p className="mt-1 max-w-sm text-sm leading-6 text-[#665C56]">
            Create a listing to start receiving applications from candidates.
          </p>
          <Link className="mt-4 text-sm font-semibold text-[#CC4E0B] hover:text-[#A93E06]" to="/recruiter/jobs/new">
            Post your first job
          </Link>
        </Card>
      ) : visibleJobs.length === 0 ? (
        <Card className="rounded-2xl border-[#E8E2DC] px-5 py-10 text-center">
          <p className="font-semibold text-[#26211E]">No matching listings</p>
          <p className="mt-1 text-sm text-[#665C56]">Try changing or clearing the selected filters.</p>
        </Card>
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {visibleJobs.map((job) => {
            const applicantCount = getApplicantCount(job);
            return (
              <Card className="recruiter-page-card flex flex-col rounded-2xl border-[#E8E2DC] p-5 sm:p-6" key={job.id}>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FDF1E8] text-[#CC4E0B]">
                      <BriefcaseBusiness aria-hidden="true" size={20} />
                    </span>
                    <div className="min-w-0">
                      <h2 className="break-words text-base font-semibold text-[#26211E]">{job.title}</h2>
                      <p className="mt-1 truncate text-sm text-[#665C56]">{job.companyName || 'Company name unavailable'}</p>
                    </div>
                  </div>
                  <Badge>{job.status || 'Status unavailable'}</Badge>
                </div>
                <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm text-[#665C56]">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin aria-hidden="true" size={15} />
                    {job.location || 'Location not specified'}
                  </span>
                  <span>{jobTypeLabels[job.jobType] || job.jobType || 'Type not specified'}</span>
                  <span className="inline-flex items-center gap-1.5">
                    <UsersRound aria-hidden="true" size={15} />
                    {applicantCount === null
                      ? 'Applicant count unavailable'
                      : `${applicantCount} ${applicantCount === 1 ? 'applicant' : 'applicants'}`}
                  </span>
                </div>
                {job.skillsRequired && (
                  <p className="mt-4 line-clamp-2 text-sm leading-6 text-[#665C56]">
                    <span className="font-medium text-[#26211E]">Skills: </span>
                    {Array.isArray(job.skillsRequired)
                      ? job.skillsRequired.join(', ')
                      : job.skillsRequired}
                  </p>
                )}
                <div className="mt-5 flex flex-wrap gap-2 border-t border-[#E8E2DC] pt-4">
                  <Link
                    className="inline-flex min-h-10 items-center justify-center rounded-xl bg-[#CC4E0B] px-3.5 text-sm font-semibold text-white transition hover:bg-[#A93E06]"
                    to={`/recruiter/jobs/${job.id}/applicants`}
                  >
                    View Applicants
                  </Link>
                  <Link
                    className="inline-flex min-h-10 items-center justify-center rounded-xl border border-[#E8E2DC] px-3.5 text-sm font-semibold text-[#26211E] transition hover:border-[#E8E2DC] hover:bg-[#FDF1E8] hover:text-[#A93E06]"
                    to={`/recruiter/jobs/${job.id}/edit`}
                  >
                    Edit listing
                  </Link>
                  <button
                    className="ml-auto min-h-10 rounded-xl px-3 text-sm font-semibold text-[#665C56] transition hover:bg-[#FDF1E8] hover:text-[#26211E] disabled:cursor-wait disabled:text-[#91867F] disabled:opacity-100"
                    disabled={updatingId === String(job.id)}
                    onClick={() => toggleStatus(job)}
                    type="button"
                  >
                    {updatingId === String(job.id)
                      ? 'Saving…'
                      : job.status === 'OPEN'
                        ? 'Close listing'
                        : 'Reopen listing'}
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
