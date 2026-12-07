import Reveal from './Reveal.jsx';

export default function SectionHeading({ title, text, center = false, light = false }) {
  return (
    <Reveal className={`max-w-2xl ${center ? 'mx-auto text-center' : ''}`}>
      <h2 className={`font-display text-3xl font-extrabold leading-tight sm:text-4xl ${light ? 'text-white' : 'text-ambi-navy'}`}>{title}</h2>
      {text && <p className={`mt-4 text-base leading-relaxed sm:text-lg ${light ? 'text-white/75' : 'text-ambi-muted'}`}>{text}</p>}
    </Reveal>
  );
}
