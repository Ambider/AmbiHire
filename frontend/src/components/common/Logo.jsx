import { Link } from 'react-router-dom';

// light = logo sits on a dark background, so it gets a white chip behind it
export default function Logo({ light = false, className = 'h-10' }) {
  return (
    <Link
      to="/"
      aria-label="AmbiHire home"
      className={`inline-flex items-center ${light ? 'rounded-lg bg-white px-3 py-2' : ''}`}
    >
      <img src="/images/ambihire-logo-nav.png" alt="AmbiHire" className={`${className} w-auto`} />
    </Link>
  );
}
