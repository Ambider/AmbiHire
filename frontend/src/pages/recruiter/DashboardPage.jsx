import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Briefcase,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Plus,
  Users,
} from 'lucide-react';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import CardHeader from '../../components/ui/CardHeader.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import PageHeader from '../../components/ui/PageHeader.jsx';
import StatCard from '../../components/ui/StatCard.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { getRecruiterDashboard } from '../../services/recruiter.js';

const statLabels = [
  ['activeJobs', 'Active jobs', Briefcase, 'brand', 'Live listings'],
  ['totalApplicants', 'Total applicants', Users, 'accent', 'Across all roles'],
  ['shortlisted', 'Shortlisted', CheckCircle2, 'success', 'Moved past screening'],
  ['upcomingInterviews', 'Upcoming interviews', CalendarDays, 'warning', 'Scheduled ahead'],
];

function getInitials(name = '') {
  return (
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join('') || '?'
  );
}

export default function RecruiterDashboardPage() {
  const { user } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    getRecruiterDashboard(user.id)
      .then(setDashboard)
      .catch((requestError) => {
        setError(requestError.message || 'Unable to load your dashboard.');
      });
  }, [user.id]);

  return (
    <div className="space-y-6">
      <PageHeader
        description={`Welcome, ${user.fullName || 'Recruiter'} — here is how your hiring desk is doing today.`}
        eyebrow="Recruiter workspace"
        title="Recruiter dashboard"
      >
        <Button to="/recruiter/jobs/new">
          <Plus aria-hidden="true" size={16} />
          Post a job
        </Button>
      </PageHeader>

      {error && (
        <Card className="p-4 text-body text-status-danger-text" role="alert">
          {error}
        </Card>
      )}

      <section aria-label="Recruiter statistics" className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {statLabels.map(([key, label, Icon, tone, hint]) => (
          <StatCard
            hint={hint}
            icon={Icon}
            key={key}
            label={label}
            tone={tone}
            value={dashboard ? dashboard[key] ?? 0 : '—'}
          />
        ))}
      </section>

      <Card className="overflow-hidden">
        <CardHeader
          action={
            <Link
              className="inline-flex items-center gap-1 text-[13px] font-semibold text-brand hover:text-brand-hover"
              to="/recruiter/jobs"
            >
              Manage jobs
              <ArrowRight aria-hidden="true" size={14} />
            </Link>
          }
          icon={ClipboardList}
          title="Recent applicants"
          description="The latest candidates who applied to your roles"
        />
        {dashboard?.recentApplicants?.length ? (
          <div className="overflow-x-auto">
            <table className="tbl min-w-[560px]">
              <thead>
                <tr>
                  <th>Candidate</th>
                  <th>Job title</th>
                  <th>Status</th>
                  <th className="text-right">Details</th>
                </tr>
              </thead>
              <tbody>
                {dashboard.recentApplicants.map((applicant) => (
                  <tr key={applicant.id}>
                    <td>
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-tint text-[10.5px] font-semibold text-brand">
                          {getInitials(applicant.candidateName)}
                        </span>
                        <span className="font-medium text-ink">
                          {applicant.candidateName || 'Candidate'}
                        </span>
                      </div>
                    </td>
                    <td className="text-muted">{applicant.jobTitle}</td>
                    <td>
                      <Badge>{applicant.status}</Badge>
                    </td>
                    <td className="text-right">
                      <Link
                        className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-brand hover:text-brand-hover"
                        to={`/recruiter/jobs/${applicant.jobId}/applicants`}
                      >
                        View
                        <ArrowRight aria-hidden="true" size={13} />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : dashboard ? (
          <EmptyState
            description="When candidates apply to your open roles they will appear here."
            icon={Users}
            title="No applicants yet"
          />
        ) : (
          <p className="p-5 text-body text-muted">Loading applicants...</p>
        )}
      </Card>
    </div>
  );
}
