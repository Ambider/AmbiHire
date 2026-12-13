import MaterialIcon from '../common/MaterialIcon.jsx';
import Reveal from '../common/Reveal.jsx';
import SectionHeading from '../common/SectionHeading.jsx';

const JOURNEYS = [
  {
    title: 'Candidate journey',
    icon: 'person',
    dark: false,
    steps: [
      ['badge', 'Create Your Profile', 'Build a professional profile and add your experience and skills.'],
      ['explore', 'Discover Opportunities', 'Explore jobs relevant to your interests and qualifications.'],
      ['send', 'Apply with Confidence', 'Submit applications and keep track of progress.'],
      ['rocket_launch', 'Move Towards Your Future', 'Connect with recruiters and progress through the hiring process.'],
    ],
  },
  {
    title: 'Recruiter journey',
    icon: 'business_center',
    dark: true,
    steps: [
      ['post_add', 'Create a Job', 'Publish job openings with clear requirements.'],
      ['person_search', 'Discover Talent', 'Find relevant candidates using smart search and matching.'],
      ['view_kanban', 'Manage Applicants', 'Organize candidates through the recruitment pipeline.'],
      ['fact_check', 'Make Better Hiring Decisions', 'Coordinate interviews and manage offers.'],
    ],
  },
];

export default function HowItWorksSection() {
  return (
    <section className="bg-ambi-canvas py-20 lg:py-24" id="how-it-works">
      <div className="mx-auto max-w-site px-4 sm:px-6 lg:px-8">
        <SectionHeading title="One Platform. Two Powerful Journeys." />
        <div className="mt-12 grid gap-6 lg:grid-cols-2">
          {JOURNEYS.map(({ title, icon, dark, steps }, journeyIndex) => (
            <Reveal
              className={`tile h-full rounded-xl p-6 sm:p-8 ${dark ? 'border border-ambi-primary bg-ambi-primary text-white' : 'border border-ambi-line bg-white text-ambi-navy'}`}
              delay={journeyIndex * 110}
              key={title}
            >
              <h3 className="flex items-center gap-2 font-display text-xl font-bold">
                <MaterialIcon className={dark ? 'text-white' : 'text-ambi-primary'} name={icon} />
                {title}
              </h3>
              <ol className="mt-6">
                {steps.map(([sIcon, name, text], i) => (
                  <li
                    className="stagger-item relative flex gap-4 pb-7 last:pb-0"
                    key={name}
                    style={{ '--i': i }}
                  >
                    {i < steps.length - 1 && (
                      <span
                        aria-hidden="true"
                        className={`step-line absolute left-5 top-11 h-[calc(100%-2.75rem)] w-px ${dark ? 'bg-white/20' : 'bg-ambi-navy/15'}`}
                      />
                    )}
                    <span
                      className={`relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold transition-transform duration-300 group-hover:scale-105 ${dark ? 'bg-white text-ambi-primary' : 'bg-ambi-primary text-white'}`}
                    >
                      {i + 1}
                    </span>
                    <div>
                      <p className="flex items-center gap-2 font-semibold">
                        <MaterialIcon
                          className={`text-[20px] ${dark ? 'text-white' : 'text-ambi-primary'}`}
                          name={sIcon}
                        />
                        {name}
                      </p>
                      <p
                        className={`mt-1 text-sm leading-relaxed ${dark ? 'text-white/70' : 'text-ambi-muted'}`}
                      >
                        {text}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
