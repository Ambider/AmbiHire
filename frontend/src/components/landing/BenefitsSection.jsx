import MaterialIcon from '../common/MaterialIcon.jsx';
import Reveal from '../common/Reveal.jsx';
import SectionHeading from '../common/SectionHeading.jsx';

const BENEFITS = [
  ['hub', 'One Connected Ecosystem', 'Bring candidates and recruiters together.'],
  ['bolt', 'Less Manual Work', 'Simplify repetitive recruitment activities.'],
  ['visibility', 'Better Visibility', 'Track recruitment progress clearly.'],
  ['lightbulb', 'Smarter Decisions', 'Use organized information and AI assistance.'],
];

export default function BenefitsSection() {
  return (
    <section className="bg-white py-20 lg:py-24" id="benefits">
      <div className="mx-auto max-w-site px-4 sm:px-6 lg:px-8">
        <SectionHeading title="Why Choose AmbiHire?" />
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {BENEFITS.map(([icon, title, text], index) => (
            <Reveal
              as="article"
              className="tile group rounded-lg border border-ambi-line bg-ambi-canvas p-6"
              delay={(index % 4) * 80}
              key={title}
            >
              <span className="tile-icon inline-flex h-12 w-12 items-center justify-center rounded-xl bg-white text-ambi-primary shadow-card">
                <MaterialIcon className="text-[26px]" name={icon} />
              </span>
              <h3 className="mt-4 font-display text-lg font-bold text-ambi-navy">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ambi-muted">{text}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
