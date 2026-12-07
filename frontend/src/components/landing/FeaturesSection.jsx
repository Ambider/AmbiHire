import MaterialIcon from '../common/MaterialIcon.jsx';
import SectionHeading from '../common/SectionHeading.jsx';

const FEATURES = [
  ['psychology', 'AI-Powered Candidate Matching', 'Identify candidates whose skills and experience align with job requirements.'],
  ['description', 'Smart Resume Parsing', 'Extract useful information from resumes and organize candidate profiles.'],
  ['work', 'Intelligent Job Management', 'Create, publish, and manage job openings.'],
  ['view_kanban', 'Candidate Pipeline Management', 'Track applicants through different hiring stages.'],
  ['event', 'Interview Management', 'Organize interview schedules and recruitment communication.'],
  ['bar_chart', 'Recruitment Analytics', 'Understand hiring performance through meaningful insights.'],
  ['person_search', 'Talent Search', 'Discover suitable candidates using relevant search criteria.'],
  ['smart_toy', 'AI Recruitment Assistant', 'Support recruitment workflows with intelligent summaries and recommendations.'],
];

export default function FeaturesSection() {
  return (
    <section id="features" className="bg-white py-20 lg:py-24">
      <div className="mx-auto max-w-site px-4 sm:px-6 lg:px-8">
        <SectionHeading title="Everything You Need to Hire Smarter" text="Powerful tools designed to simplify every stage of the recruitment journey." />
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map(([icon, title, text]) => (
            <article key={title} className="group rounded-lg border border-ambi-line bg-ambi-canvas p-6  transition-transform duration-200 ">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-ambi-primary/10 text-ambi-primary">
                <MaterialIcon name={icon} className="text-[26px]" />
              </span>
              <h3 className="mt-5 font-display text-lg font-bold text-ambi-navy">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ambi-muted">{text}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
