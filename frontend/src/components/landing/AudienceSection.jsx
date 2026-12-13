import Button from '../common/Button.jsx';
import MaterialIcon from '../common/MaterialIcon.jsx';
import Reveal from '../common/Reveal.jsx';

export default function AudienceSection({
  id,
  title,
  text,
  points,
  cta,
  visual,
  reverse = false,
  className = '',
}) {
  return (
    <section className={`relative overflow-hidden py-20 lg:py-24 ${className}`} id={id}>
      <div className="mx-auto grid max-w-site items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:gap-16 lg:px-8">
        <Reveal className={reverse ? 'lg:order-2' : ''} variant={reverse ? 'right' : 'left'}>
          <h2 className="font-display text-3xl font-extrabold leading-tight text-ambi-navy sm:text-4xl">
            {title}
          </h2>
          <p className="mt-4 text-lg leading-relaxed text-ambi-muted">{text}</p>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2">
            {points.map(([icon, label], index) => (
              <li
                className="stagger-item flex items-center gap-3 rounded-xl border border-ambi-line bg-white px-4 py-3 text-sm font-medium text-ambi-ink transition-colors duration-200 hover:border-ambi-primary/30"
                key={label}
                style={{ '--i': index }}
              >
                <MaterialIcon className="text-ambi-primary" name={icon} />
                {label}
              </li>
            ))}
          </ul>
          <Button className="mt-8" to={cta.to}>
            {cta.label}
          </Button>
        </Reveal>
        <Reveal delay={140} variant={reverse ? 'left' : 'right'}>
          <div className="float-slow">{visual}</div>
        </Reveal>
      </div>
    </section>
  );
}
