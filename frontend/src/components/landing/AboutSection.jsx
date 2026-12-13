import Button from '../common/Button.jsx';
import MaterialIcon from '../common/MaterialIcon.jsx';
import Reveal from '../common/Reveal.jsx';

const POINTS = [
  'Candidates, recruiters and admins in one place',
  'Matching that connects skills to roles',
  'Clear visibility across every hiring stage',
];
const NODES = [
  ['person', 'Candidates', 'left-0 top-4'],
  ['badge', 'Recruiters', 'right-0 top-4'],
  ['work', 'Jobs', 'left-0 bottom-4'],
  ['admin_panel_settings', 'Admins', 'right-0 bottom-4'],
];

export default function AboutSection() {
  return (
    <section className="bg-ambi-canvas py-20 lg:py-24" id="about">
      <div className="mx-auto grid max-w-site items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:gap-16 lg:px-8">
        <Reveal variant="left">
          <h2 className="font-display text-3xl font-extrabold leading-tight text-ambi-navy sm:text-4xl">
            Recruitment, Reimagined for a Smarter Tomorrow
          </h2>
          <p className="mt-4 text-lg leading-relaxed text-ambi-muted">
            AmbiHire brings candidates, recruiters, and platform management together in one
            connected recruitment ecosystem.
          </p>
          <ul className="mt-6 space-y-3">
            {POINTS.map((p, index) => (
              <li
                className="stagger-item flex items-start gap-3 text-ambi-ink"
                key={p}
                style={{ '--i': index }}
              >
                <MaterialIcon className="mt-0.5 text-ambi-primary" filled name="check_circle" />
                {p}
              </li>
            ))}
          </ul>
          <Button className="mt-8" to="#features">
            Discover AmbiHire
          </Button>
        </Reveal>
        <Reveal delay={140} variant="right">
          <div className="relative mx-auto h-80 w-full max-w-md rounded-xl bg-white sm:h-96">
            <div className="absolute left-1/2 top-1/2 flex h-28 w-28 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full bg-ambi-navy text-white shadow-float ring-8 ring-ambi-primary/5">
              <MaterialIcon className="text-[28px] text-ambi-primary" name="auto_awesome" />
              <span className="mt-1 text-xs font-semibold">Smart match</span>
            </div>
            {NODES.map(([icon, label, pos], index) => (
              <div
                className={`absolute ${pos} flex w-28 flex-col items-center gap-1 rounded-lg border border-ambi-line bg-white p-3 transition-transform duration-300 hover:-translate-y-1 hover:border-ambi-primary/30`}
                key={label}
                style={{ animationDelay: `${index * -1.6}s` }}
              >
                <MaterialIcon className="text-[26px] text-ambi-blue" name={icon} />
                <span className="text-xs font-semibold text-ambi-navy">{label}</span>
              </div>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
