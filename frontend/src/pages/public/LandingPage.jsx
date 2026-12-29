import {
  ArrowRight,
  ArrowUpRight,
  BriefcaseBusiness,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Search,
  UserRound,
  Video,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';

const features = [
  {
    icon: Search,
    title: 'Smart Job Discovery',
    description:
      'Explore opportunities with practical search and filters that help you focus on roles that fit.',
    tone: 'bg-[#FDF1E8] text-[#CC4E0B]',
  },
  {
    icon: ClipboardCheck,
    title: 'Seamless Applications',
    description:
      'Apply to roles and keep your submitted applications organized in one place.',
    tone: 'bg-[#FDF1E8] text-[#CC4E0B]',
  },
  {
    icon: UserRound,
    title: 'Candidate Profile Management',
    description:
      'Build a clear professional profile and keep your experience and skills up to date.',
    tone: 'bg-[#FDF1E8] text-[#CC4E0B]',
  },
  {
    icon: Video,
    title: 'Interview Tracking',
    description:
      'Keep interview schedules, meeting details and notes easy to find.',
    tone: 'bg-[#FDF1E8] text-[#A93E06]',
  },
];

const steps = [
  {
    number: '01',
    title: 'Create your profile',
    description: 'Add your experience, skills and resume to your candidate workspace.',
  },
  {
    number: '02',
    title: 'Discover opportunities',
    description: 'Search open roles and explore the details that matter to you.',
  },
  {
    number: '03',
    title: 'Move forward with clarity',
    description: 'Track your applications and keep interview details close at hand.',
  },
];

export default function LandingPage() {
  const { user } = useAuth();
  const jobsPath = user?.role === 'CANDIDATE' ? '/candidate/jobs' : '/jobs';
  const getStartedPath = user
    ? user.role === 'CANDIDATE'
      ? '/candidate/dashboard'
      : '/jobs'
    : '/register';

  return (
    <div className="landing-page overflow-hidden bg-white text-[#26211E]">
      <section className="landing-hero relative isolate">
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 pb-20 pt-14 sm:px-6 sm:pb-24 sm:pt-20 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10 lg:px-8 lg:pb-28 lg:pt-24">
          <div className="relative z-10">
            <h1 className="max-w-3xl text-4xl font-semibold leading-[1.08] tracking-[-0.04em] text-[#26211E] sm:text-5xl lg:text-6xl">
              Find Your Next Opportunity.
              <span className="landing-headline-accent mt-1 block">
                Build Your Future.
              </span>
            </h1>
            <p className="mt-6 max-w-xl text-base leading-7 text-[#665C56] sm:text-lg sm:leading-8">
              AmbiHire brings job discovery, applications, candidate profiles
              and interview details together—so you can focus on taking the
              next step in your career.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                className="landing-primary-button inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#CC4E0B] px-6 py-3 text-sm font-semibold text-white shadow-[0_10px_24px_rgba(204,78,11,0.2)] transition hover:-translate-y-0.5 hover:bg-[#A93E06] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F2C5A7]"
                to={jobsPath}
              >
                Explore Jobs
                <ArrowRight aria-hidden="true" size={17} />
              </Link>
              <Link
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-[#E8E2DC] bg-white/80 px-6 py-3 text-sm font-semibold text-[#26211E] transition hover:-translate-y-0.5 hover:border-[#E8E2DC] hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F2C5A7]"
                to={getStartedPath}
              >
                {user ? 'Go to Dashboard' : 'Get Started'}
                <ArrowUpRight aria-hidden="true" size={16} />
              </Link>
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-[#665C56]">
              {['Explore roles', 'Manage your profile', 'Track your progress'].map(
                (item) => (
                  <span className="inline-flex items-center gap-2" key={item}>
                    <Check
                      aria-hidden="true"
                      className="rounded-full bg-[#FDF1E8] p-0.5 text-[#CC4E0B]"
                      size={17}
                    />
                    {item}
                  </span>
                ),
              )}
            </div>
          </div>

          <div
            aria-label="Illustration of the AmbiHire candidate workspace"
            className="landing-hero-visual relative mx-auto w-full max-w-[540px]"
            role="img"
          >
            <div className="landing-visual-card landing-visual-main">
              <div className="flex items-center justify-between border-b border-[#E8E2DC] px-5 py-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#CC4E0B] text-white">
                    <BriefcaseBusiness aria-hidden="true" size={17} />
                  </span>
                  <span>
                    <span className="block text-sm font-semibold text-[#26211E]">
                      Your next step
                    </span>
                    <span className="mt-0.5 block text-xs text-[#91867F]">
                      Candidate workspace
                    </span>
                  </span>
                </div>
              </div>
              <div className="p-5">
                <div className="flex items-start justify-between gap-4 rounded-2xl border border-[#E8E2DC] bg-[#F4F1EE] p-4">
                  <div>
                    <p className="text-xs font-medium text-[#91867F]">
                      Opportunity
                    </p>
                    <p className="mt-1 text-base font-semibold text-[#26211E]">
                      Find a role that fits
                    </p>
                    <p className="mt-1 text-xs text-[#665C56]">
                      Browse open positions
                    </p>
                  </div>
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FDF1E8] text-[#CC4E0B]">
                    <Search aria-hidden="true" size={19} />
                  </span>
                </div>
                <div className="mt-4 space-y-3">
                  {[
                    ['Profile', 'Keep your experience up to date', UserRound],
                    ['Applications', 'Follow your application progress', ClipboardCheck],
                    ['Interviews', 'Keep interview details together', Video],
                  ].map(([label, description, Icon]) => (
                    <div className="flex items-center gap-3" key={label}>
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FDF1E8] text-[#CC4E0B]">
                        <Icon aria-hidden="true" size={17} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold text-[#26211E]">
                          {label}
                        </span>
                        <span className="mt-0.5 block truncate text-xs text-[#91867F]">
                          {description}
                        </span>
                      </span>
                      <CheckCircle2
                        aria-hidden="true"
                        className="shrink-0 text-[#CC4E0B]"
                        size={17}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-semibold tracking-tight text-[#26211E] sm:text-4xl">
            Everything you need to move forward
          </h2>
          <p className="mt-4 text-base leading-7 text-[#665C56]">
            A connected candidate experience for discovering opportunities and
            managing each step of your search.
          </p>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:mt-14 lg:grid-cols-4">
          {features.map(({ icon: Icon, title, description, tone }) => (
            <article
              className="landing-feature-card rounded-2xl border border-[#E8E2DC] bg-white p-5 shadow-[0_5px_18px_rgba(38,33,30,0.035)] sm:p-6"
              key={title}
            >
              <span className={`flex h-12 w-12 items-center justify-center rounded-2xl ${tone}`}>
                <Icon aria-hidden="true" size={21} />
              </span>
              <h3 className="mt-5 text-base font-semibold text-[#26211E]">
                {title}
              </h3>
              <p className="mt-2 text-sm leading-6 text-[#665C56]">
                {description}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section className="bg-[#F4F1EE]">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-[0.8fr_1.2fr] lg:items-start lg:gap-16 lg:px-8 lg:py-24">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#CC4E0B]">
              How it works
            </span>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-[#26211E] sm:text-4xl">
              A more organized job search, step by step.
            </h2>
            <p className="mt-4 text-base leading-7 text-[#665C56]">
              Bring the essentials of your search together and spend less time
              keeping track of the details.
            </p>
            <Link
              className="mt-7 inline-flex items-center gap-2 text-sm font-semibold text-[#CC4E0B] transition hover:gap-3 hover:text-[#A93E06]"
              to={jobsPath}
            >
              Start exploring
              <ArrowRight aria-hidden="true" size={17} />
            </Link>
          </div>
          <ol className="space-y-3">
            {steps.map((step) => (
              <li
                className="flex gap-4 rounded-2xl border border-[#E8E2DC] bg-white p-5 shadow-[0_5px_18px_rgba(38,33,30,0.03)] sm:gap-5 sm:p-6"
                key={step.number}
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FDF1E8] text-sm font-bold text-[#CC4E0B]">
                  {step.number}
                </span>
                <span>
                  <span className="block text-base font-semibold text-[#26211E]">
                    {step.title}
                  </span>
                  <span className="mt-1.5 block text-sm leading-6 text-[#665C56]">
                    {step.description}
                  </span>
                </span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="px-4 py-16 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
        <div className="landing-final-cta relative mx-auto max-w-7xl overflow-hidden rounded-[28px] bg-[#26211E] px-6 py-12 text-center shadow-[0_20px_50px_rgba(38,33,30,0.16)] sm:px-10 sm:py-16">
          <div className="relative z-10 mx-auto max-w-2xl">
            <h2 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              Make your next move with confidence.
            </h2>
            <p className="mt-4 text-sm leading-6 text-white/70 sm:text-base sm:leading-7">
              Explore opportunities and keep your candidate journey organized
              with AmbiHire.
            </p>
            <Link
              className="mt-7 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#CC4E0B] px-6 py-3 text-sm font-semibold text-white transition hover:-translate-y-0.5 hover:bg-[#A93E06] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              to={getStartedPath}
            >
              {user ? 'Go to Dashboard' : 'Get Started'}
              <ArrowRight aria-hidden="true" size={17} />
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-[#E8E2DC] bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
          <Link
            className="inline-flex w-fit items-center gap-2 text-lg font-semibold text-[#26211E]"
            to="/"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#CC4E0B] text-white">
              <BriefcaseBusiness aria-hidden="true" size={17} />
            </span>
            AmbiHire
          </Link>
          <nav aria-label="Footer navigation" className="flex flex-wrap gap-x-6 gap-y-3 text-sm">
            <Link className="text-[#665C56] transition hover:text-[#A93E06]" to={jobsPath}>
              Explore Jobs
            </Link>
            {!user && (
              <>
                <Link className="text-[#665C56] transition hover:text-[#A93E06]" to="/login">
                  Login
                </Link>
                <Link className="text-[#665C56] transition hover:text-[#A93E06]" to="/register">
                  Register
                </Link>
              </>
            )}
            {user?.role === 'CANDIDATE' && (
              <Link className="text-[#665C56] transition hover:text-[#A93E06]" to="/candidate/dashboard">
                Candidate Dashboard
              </Link>
            )}
          </nav>
          <p className="text-xs text-[#91867F]">
            A simpler way to manage your career journey.
          </p>
        </div>
      </footer>
    </div>
  );
}
