import { useEffect, useMemo, useState } from 'react';
import { Building2, Check, ClipboardList, MapPin, Search } from 'lucide-react';
import Badge from '../../components/ui/Badge.jsx';
import Card from '../../components/ui/Card.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import FilterPills from '../../components/ui/FilterPills.jsx';
import PageHeader from '../../components/ui/PageHeader.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { getMyApplications } from '../../services/applications.js';

const statuses = [
  ['ALL', 'All'],
  ['APPLIED', 'Applied'],
  ['SHORTLISTED', 'Shortlisted'],
  ['INTERVIEW', 'Interview'],
  ['HIRED', 'Hired'],
  ['REJECTED', 'Rejected'],
];

const STEPS = ['APPLIED', 'SHORTLISTED', 'INTERVIEW', 'HIRED'];
const STEP_LABELS = {
  APPLIED: 'Applied',
  SHORTLISTED: 'Shortlisted',
  INTERVIEW: 'Interview',
  HIRED: 'Hired',
};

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

function StatusTrack({ status }) {
  if (status === 'REJECTED') {
    return (
      <p className="mt-4 rounded-lg bg-status-danger-bg/70 px-3 py-2 text-[12px] font-medium text-status-danger-text">
        This application is closed.
      </p>
    );
  }

  const currentIndex = Math.max(0, STEPS.indexOf(status));
  return (
    <div className="mt-5">
      <div className="relative">
        <span aria-hidden="true" className="absolute left-[12.5%] right-[12.5%] top-3 h-px bg-border" />
        <span
          aria-hidden="true"
          className="absolute left-[12.5%] top-3 h-px bg-brand/60 transition-all"
          style={{ width: `calc(75% * ${currentIndex / (STEPS.length - 1)})` }}
        />
        <div className="relative grid grid-cols-4">
          {STEPS.map((step, index) => {
            const done = index < currentIndex;
            const active = index === currentIndex;
            return (
              <div className="flex flex-col items-center gap-1.5" key={step}>
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-semibold ring-4 ring-surface ${
                    done || active
                      ? 'bg-brand text-white'
                      : 'border border-border bg-surface text-faint'
                  }`}
                >
                  {done ? <Check aria-hidden="true" size={12} /> : index + 1}
                </span>
                <span
                  className={`text-center text-[10px] font-medium leading-tight sm:text-[11px] ${
                    active ? 'text-ink' : done ? 'text-muted' : 'text-faint'
                  }`}
                >
                  {STEP_LABELS[step]}
                </span>
              </div>
            );
          })}
        </div>
      </div>
      <span className="sr-only">{`Stage ${currentIndex + 1} of ${STEPS.length}: ${STEP_LABELS[status]}`}</span>
    </div>
  );
}

export default function CandidateApplicationsPage() {
  const { user } = useAuth();
  const [applications, setApplications] = useState([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    getMyApplications(user.id, controller.signal)
      .then(setApplications)
      .catch((requestError) => {
        if (!controller.signal.aborted) {
          setError(requestError.message || 'Unable to load your applications.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [user.id]);

  const filteredApplications = useMemo(() => {
    const term = search.trim().toLowerCase();
    return applications.filter((application) => {
      const title = application.jobTitle || application.job?.title || '';
      const company =
        application.companyName || application.job?.companyName || '';
      const matchesSearch =
        !term || `${title} ${company}`.toLowerCase().includes(term);
      const matchesStatus =
        status === 'ALL' || application.status === status;
      return matchesSearch && matchesStatus;
    });
  }, [applications, search, status]);

  const counts = useMemo(() => {
    const next = { ALL: applications.length };
    applications.forEach((application) => {
      next[application.status] = (next[application.status] || 0) + 1;
    });
    return next;
  }, [applications]);

  return (
    <div className="space-y-5">
      <PageHeader
        description="Every role you've applied to, with its current stage in the hiring process."
        eyebrow="Candidate workspace"
        title="My applications"
      />

      <Card className="p-4">
        <div className="relative">
          <span className="sr-only">Search applications</span>
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint"
            size={16}
          />
          <input
            aria-label="Search by job title or company"
            className="field pl-9"
            id="application-search"
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by job title or company"
            value={search}
          />
        </div>
        <div className="mt-3">
          <FilterPills
            counts={counts}
            label="Filter by status"
            onChange={setStatus}
            options={statuses}
            value={status}
          />
        </div>
      </Card>

      {error && (
        <Card className="p-5 text-body text-status-danger-text" role="alert">
          {error}
        </Card>
      )}
      {!error && loading && (
        <Card className="p-5 text-body text-muted">Loading applications...</Card>
      )}
      {!error && !loading && filteredApplications.length === 0 && (
        <Card>
          <EmptyState
            description={
              applications.length
                ? 'No applications match your search or status filter.'
                : 'When you apply to a role it will appear here so you can follow every stage.'
            }
            icon={ClipboardList}
            title={applications.length ? 'Nothing matches those filters' : 'No applications yet'}
          />
        </Card>
      )}
      {!error && !loading && filteredApplications.length > 0 && (
        <div className="space-y-3.5">
          {filteredApplications.map((application) => {
            const title = application.jobTitle || application.job?.title || 'Job';
            const company =
              application.companyName || application.job?.companyName || '';
            const location = application.location || application.job?.location || '';
            return (
              <Card className="p-5" key={application.id}>
                <div className="flex items-start gap-3.5">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-tint font-display text-[13px] font-bold text-brand">
                    {companyInitials(company || title)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
                      <div className="min-w-0">
                        <h2 className="truncate font-display text-[15px] font-semibold text-ink">
                          {title}
                        </h2>
                        <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12.5px] text-muted">
                          {company && (
                            <span className="inline-flex items-center gap-1.5">
                              <Building2 aria-hidden="true" size={13} />
                              {company}
                            </span>
                          )}
                          {location && (
                            <span className="inline-flex items-center gap-1.5">
                              <MapPin aria-hidden="true" size={13} />
                              {location}
                            </span>
                          )}
                          <span>
                            Applied {formatDate(application.appliedAt || application.createdAt)}
                          </span>
                        </div>
                      </div>
                      <Badge>{application.status}</Badge>
                    </div>
                    <StatusTrack status={application.status} />
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
