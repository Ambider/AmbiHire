import MaterialIcon from '../common/MaterialIcon.jsx';
import SectionHeading from '../common/SectionHeading.jsx';

const BENEFITS = [
  ['hub', 'One Connected Ecosystem', 'Bring candidates and recruiters together.'],
  ['bolt', 'Less Manual Work', 'Simplify repetitive recruitment activities.'],
  ['visibility', 'Better Visibility', 'Track recruitment progress clearly.'],
  ['lightbulb', 'Smarter Decisions', 'Use organized information and AI assistance.'],
];

export default function BenefitsSection() {
  return (
    <section id="benefits" className="bg-white py-20 lg:py-24">
      <div className="mx-auto max-w-site px-4 sm:px-6 lg:px-8">
        <SectionHeading title="Why Choose AmbiHire?" />
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {BENEFITS.map(([icon, title, text]) => (
            <article key={title} className="rounded-lg border border-ambi-line bg-ambi-canvas p-6 ">
              <MaterialIcon name={icon} className="text-[32px] text-ambi-primary" />
              <h3 className="mt-4 font-display text-lg font-bold text-ambi-navy">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ambi-muted">{text}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
