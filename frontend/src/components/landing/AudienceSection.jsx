import Button from '../common/Button.jsx';
import MaterialIcon from '../common/MaterialIcon.jsx';
import Reveal from '../common/Reveal.jsx';

export default function AudienceSection({ id, title, text, points, cta, visual, reverse = false, className = '' }) {
  return (
    <section id={id} className={`py-20 lg:py-24 ${className}`}>
      <div className="mx-auto grid max-w-site items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:gap-16 lg:px-8">
        <Reveal className={reverse ? 'lg:order-2' : ''}>
          <h2 className="font-display text-3xl font-extrabold leading-tight text-ambi-navy sm:text-4xl">{title}</h2>
          <p className="mt-4 text-lg leading-relaxed text-ambi-muted">{text}</p>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2">
            {points.map(([icon, label]) => (
              <li key={label} className="flex items-center gap-3 rounded-xl border border-ambi-line bg-white px-4 py-3 text-sm font-medium text-ambi-ink">
                <MaterialIcon name={icon} className="text-ambi-primary" />{label}
              </li>
            ))}
          </ul>
          <Button to={cta.to} className="mt-8">{cta.label}</Button>
        </Reveal>
        <Reveal delay={100}>{visual}</Reveal>
      </div>
    </section>
  );
}
