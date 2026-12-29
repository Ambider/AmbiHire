import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock3,
  GraduationCap,
  MapPin,
  Users,
  Wallet,
} from 'lucide-react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useNotifications } from '../../context/NotificationContext.jsx';
import { applyToJob } from '../../services/applications.js';
import { getJobById } from '../../services/jobs.js';

function firstValue(...values) {
  return values.find(
    (value) => value !== undefined && value !== null && String(value).trim(),
  );
}

function listValues(...values) {
  const value = firstValue(...values, '');
  if (Array.isArray(value)) return value.map(String).map((item) => item.trim()).filter(Boolean);
  return String(value)
    .split(/[,\n]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function formatDate(value) {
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

function Detail({ icon: Icon, label, value }) {
  if (!value) return null;
  return (
    <div className="flex items-start gap-3 rounded-xl border border-[#E8EEF2] bg-[#FAFCFD] p-4">
      <Icon aria-hidden="true" className="mt-0.5 shrink-0 text-[#0F7F77]" size={17} />
      <div className="min-w-0">
        <p className="text-xs font-medium uppercase tracking-wide text-[#8492A3]">
          {label}
        </p>
        <p className="mt-1 break-words text-sm font-medium text-[#253449]">
          {value}
        </p>
      </div>
    </div>
  );
}

export default function InternshipDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { addNotification } = useNotifications();
  const location = useLocation();
  const navigate = useNavigate();
  const [internship, setInternship] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [applicationError, setApplicationError] = useState('');
  const [applied, setApplied] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setInternship(null);

    getJobById(id)
      .then((result) => {
        if (result.jobType !== 'INTERNSHIP') {
          throw new Error('This opportunity is not an internship listing.');
        }
        if (active) setInternship(result);
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError.message || 'Unable to load this internship.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  const companyName = internship
    ? firstValue(internship.companyName, internship.company?.name, '')
    : '';
  const skills = internship
    ? listValues(
        internship.skillsRequired,
        internship.skills_required,
        internship.requiredSkills,
        internship.required_skills,
      )
    : [];
  const qualifications = internship
    ? firstValue(
        internship.eligibleQualifications,
        internship.eligible_qualifications,
        internship.eligibleDegree,
        internship.eligible_degree,
        internship.eligibility,
        internship.educationEligibility,
        internship.education_eligibility,
        internship.qualification,
      )
    : '';
  const semester = internship
    ? firstValue(
        internship.eligibleSemester,
        internship.eligible_semester,
        internship.semesterEligibility,
        internship.semester_eligibility,
        internship.eligibleYear,
        internship.eligible_year,
      )
    : '';
  const duration = internship
    ? firstValue(
        internship.internshipDuration,
        internship.internship_duration,
        internship.duration,
        internship.durationMonths,
        internship.duration_months,
      )
    : '';
  const stipend = internship
    ? firstValue(
        internship.stipendRange,
        internship.stipend_range,
        internship.stipend,
        internship.salaryRange,
        internship.salary_range,
      )
    : '';
  const workMode = internship
    ? firstValue(
        internship.workMode,
        internship.work_mode,
        internship.workplaceType,
        internship.mode,
      )
    : '';
  const startDate = internship
    ? firstValue(internship.startDate, internship.start_date)
    : '';
  const deadline = internship
    ? firstValue(
        internship.applicationDeadline,
        internship.application_deadline,
        internship.lastDateToApply,
        internship.last_date_to_apply,
        internship.deadline,
      )
    : '';
  const openings = internship
    ? firstValue(
        internship.numberOfOpenings,
        internship.number_of_openings,
        internship.openings,
        internship.positionsAvailable,
        internship.positions_available,
      )
    : '';
  const selectionProcess = internship
    ? firstValue(internship.selectionProcess, internship.selection_process)
    : '';
  const responsibilities = internship
    ? firstValue(
        internship.rolesAndResponsibilities,
        internship.roles_and_responsibilities,
        internship.responsibilities,
      )
    : '';
  const companyDescription = internship
    ? firstValue(
        internship.companyDescription,
        internship.company_description,
        internship.company?.description,
      )
    : '';

  async function handleApply() {
    if (!user) {
      navigate('/login', { state: { from: location } });
      return;
    }
    if (user.role !== 'CANDIDATE') {
      setApplicationError('Only candidate accounts can apply to internships.');
      return;
    }

    setSubmitting(true);
    setApplicationError('');
    try {
      await applyToJob(internship.id, user.id, internship);

      const message = `Your application for ${internship.title} at ${companyName || 'this company'} was submitted.`;
      addNotification({
        title: 'Internship application submitted',
        message,
        type: 'APPLICATION',
        link: '/candidate/applications',
      });
      if (internship.recruiterId) {
        addNotification(
          {
            title: 'New internship applicant received',
            message: `A candidate applied for ${internship.title}.`,
            type: 'APPLICATION',
            link: `/recruiter/jobs/${internship.id}/applicants`,
          },
          internship.recruiterId,
          'RECRUITER',
        );
      }
      setApplied(true);
    } catch (requestError) {
      setApplicationError(
        requestError.response?.data?.message ||
          requestError.message ||
          'Unable to submit your application.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <Link
        className="inline-flex items-center gap-2 text-sm font-semibold text-[#52657A] transition hover:text-[#0F7F77]"
        to="/candidate/internships"
      >
        <ArrowLeft aria-hidden="true" size={16} />
        Back to internships
      </Link>

      {loading && (
        <Card className="animate-pulse rounded-2xl p-6 text-sm text-[#64748B]" role="status">
          Loading internship details...
        </Card>
      )}
      {!loading && error && (
        <Card className="rounded-2xl border-[#FECACA] bg-[#FEF7F7] p-5 text-sm text-[#991B1B]" role="alert">
          {error}
        </Card>
      )}
      {!loading && internship && (
        <Card className="overflow-hidden rounded-2xl border-[#E5EBF0] shadow-[0_8px_28px_rgba(20,43,74,0.05)]">
          <div className="border-b border-[#E8EEF2] bg-[linear-gradient(125deg,#F8FBFC_0%,#F0F7F7_58%,#F2F7FB_100%)] p-5 sm:p-7">
            <div className="flex flex-col justify-between gap-5 md:flex-row md:items-start">
              <div className="flex min-w-0 items-start gap-4">
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-white bg-white text-[#356FC4] shadow-sm">
                  {firstValue(
                    internship.companyLogoUrl,
                    internship.company_logo_url,
                    internship.companyLogo,
                    internship.company?.logoUrl,
                    internship.company?.logo,
                    internship.logoUrl,
                    internship.logo,
                  ) ? (
                    <img
                      alt={`${companyName} logo`}
                      className="h-full w-full rounded-2xl object-contain"
                      src={firstValue(
                        internship.companyLogoUrl,
                        internship.company_logo_url,
                        internship.companyLogo,
                        internship.company?.logoUrl,
                        internship.company?.logo,
                        internship.logoUrl,
                        internship.logo,
                      )}
                    />
                  ) : (
                    <Building2 aria-hidden="true" size={24} />
                  )}
                </span>
                <div className="min-w-0">
                  <Badge className="!rounded-full !border !border-[#D5E9E7] !bg-[#F0F8F7] !px-2.5 !py-1 !font-medium !text-[#176B66]">
                    Internship
                  </Badge>
                  <h1 className="mt-3 break-words text-2xl font-semibold tracking-tight text-[#142B4A] sm:text-3xl">
                    {internship.title}
                  </h1>
                  {companyName && (
                    <p className="mt-2 text-sm font-medium text-[#52657A]">
                      {companyName}
                    </p>
                  )}
                </div>
              </div>
              <Button
                className="inline-flex min-h-11 items-center justify-center gap-2 !rounded-xl !bg-[#0F9D91] !px-5 !font-semibold !text-white hover:!bg-[#0D8B81]"
                disabled={applied || submitting}
                onClick={handleApply}
                type="button"
              >
                <BriefcaseBusiness aria-hidden="true" size={16} />
                {applied
                  ? 'Application submitted'
                  : submitting
                    ? 'Applying...'
                    : 'Apply Now'}
              </Button>
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              {workMode && (
                <Badge className="!rounded-full !border !border-[#DCE7F4] !bg-[#F1F6FC] !px-2.5 !py-1 !font-medium !text-[#355D91]">
                  {String(workMode).replace(/[_-]+/g, ' ')}
                </Badge>
              )}
              {internship.location && (
                <Badge className="!rounded-full !border !border-[#E5EBF0] !bg-white !px-2.5 !py-1 !font-medium !text-[#52657A]">
                  {internship.location}
                </Badge>
              )}
            </div>
          </div>

          <div className="space-y-7 p-5 sm:p-7">
            {applicationError && (
              <p className="rounded-xl border border-[#FECACA] bg-[#FEF7F7] p-3 text-sm text-[#991B1B]" role="alert">
                {applicationError}
              </p>
            )}
            {applied && (
              <p className="rounded-xl border border-[#BBE8C8] bg-[#F0FAF5] p-3 text-sm text-[#176B47]" role="status">
                Your application was submitted.{' '}
                <Link className="font-semibold underline" to="/candidate/applications">
                  View My Applications
                </Link>
              </p>
            )}

            <section>
              <h2 className="text-lg font-semibold text-[#142B4A]">Opportunity details</h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <Detail
                  icon={GraduationCap}
                  label="Educational qualifications"
                  value={qualifications}
                />
                <Detail
                  icon={GraduationCap}
                  label="Semester / year eligibility"
                  value={semester}
                />
                <Detail icon={Clock3} label="Duration" value={duration} />
                <Detail icon={Wallet} label="Stipend" value={stipend} />
                <Detail icon={BriefcaseBusiness} label="Work mode" value={workMode} />
                <Detail icon={MapPin} label="Location" value={internship.location} />
                <Detail
                  icon={CalendarDays}
                  label="Internship start date"
                  value={formatDate(startDate)}
                />
                <Detail
                  icon={CalendarDays}
                  label="Last date to apply"
                  value={formatDate(deadline)}
                />
                <Detail icon={Users} label="Available positions" value={openings} />
              </div>
            </section>

            {internship.description && (
              <section>
                <h2 className="text-lg font-semibold text-[#142B4A]">About the internship</h2>
                <p className="mt-3 whitespace-pre-line text-sm leading-7 text-[#64748B]">
                  {internship.description}
                </p>
              </section>
            )}

            {responsibilities && (
              <section>
                <h2 className="text-lg font-semibold text-[#142B4A]">
                  Roles and responsibilities
                </h2>
                <p className="mt-3 whitespace-pre-line text-sm leading-7 text-[#64748B]">
                  {responsibilities}
                </p>
              </section>
            )}

            {skills.length > 0 && (
              <section>
                <h2 className="text-lg font-semibold text-[#142B4A]">Required skills</h2>
                <div className="mt-3 flex flex-wrap gap-2">
                  {skills.map((skill) => (
                    <Badge
                      className="!rounded-full !border !border-[#E5EBF0] !bg-[#F8FAFC] !px-3 !py-1.5 !font-medium !text-[#52657A]"
                      key={skill}
                    >
                      {skill}
                    </Badge>
                  ))}
                </div>
              </section>
            )}

            {selectionProcess && (
              <section>
                <h2 className="text-lg font-semibold text-[#142B4A]">Selection process</h2>
                <p className="mt-3 whitespace-pre-line text-sm leading-7 text-[#64748B]">
                  {selectionProcess}
                </p>
              </section>
            )}

            {companyDescription && (
              <section className="border-t border-[#EDF1F4] pt-6">
                <h2 className="flex items-center gap-2 text-lg font-semibold text-[#142B4A]">
                  <Building2 aria-hidden="true" className="text-[#0F7F77]" size={19} />
                  About {companyName || 'the company'}
                </h2>
                <p className="mt-3 whitespace-pre-line text-sm leading-7 text-[#64748B]">
                  {companyDescription}
                </p>
              </section>
            )}

            <div className="border-t border-[#EDF1F4] pt-5">
              <Button
                className="inline-flex min-h-11 items-center justify-center gap-2 !rounded-xl !bg-[#0F9D91] !px-5 !font-semibold !text-white hover:!bg-[#0D8B81]"
                disabled={applied || submitting}
                onClick={handleApply}
                type="button"
              >
                <CheckCircle2 aria-hidden="true" size={16} />
                {applied
                  ? 'Application submitted'
                  : submitting
                    ? 'Applying...'
                    : 'Apply Now'}
              </Button>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
