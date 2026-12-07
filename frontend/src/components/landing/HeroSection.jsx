import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Button from '../common/Button.jsx';
import MaterialIcon from '../common/MaterialIcon.jsx';
import { MatchRing, Person, JobCard, Window } from './Mocks.jsx';

export default function HeroSection() {
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  const onSearch = (e) => {
    e.preventDefault();
    navigate(query.trim() ? `/jobs?q=${encodeURIComponent(query.trim())}` : '/jobs');
  };

  return (
    <section id="home" className="bg-ambi-canvas">
      <div className="mx-auto grid max-w-site items-center gap-12 px-4 py-14 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:gap-16 lg:px-8 lg:py-24">
        <div>
          <p className="text-sm font-semibold text-ambi-primary">The future of smart recruitment</p>
          <h1 className="mt-4 font-display text-5xl font-extrabold leading-[1.05] tracking-tight text-ambi-ink sm:text-6xl lg:text-7xl">
            Find the Right Talent.<br />Build the Right Future.
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-ambi-muted">
            One intelligent platform connecting exceptional talent with the right opportunities. Simplify hiring, discover potential, and build stronger teams with AmbiHire.
          </p>
          <form onSubmit={onSearch} role="search" className="mt-8 flex max-w-xl items-center gap-2 rounded-full border border-ambi-line bg-white p-1.5 pl-5">
            <MaterialIcon name="search" className="text-ambi-faint" />
            <label htmlFor="hero-search" className="sr-only">Search jobs</label>
            <input id="hero-search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search roles, skills or keywords" className="min-w-0 flex-1 bg-transparent px-2 py-2 text-sm text-ambi-ink outline-none placeholder:text-ambi-faint" />
            <button type="submit" className="h-10 rounded-full bg-ambi-primary px-6 text-sm font-semibold text-white hover:bg-ambi-primary-hover">Explore Opportunities</button>
          </form>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
            <Link to="/register" className="inline-flex items-center gap-1 text-sm font-semibold text-ambi-primary underline underline-offset-4 hover:text-ambi-primary-hover">
              Start Hiring <MaterialIcon name="arrow_outward" className="text-[18px]" />
            </Link>
            <span className="text-sm text-ambi-muted">One platform. Better connections. Smarter hiring.</span>
          </div>
        </div>
        <div className="animate-[heroIn_0.8s_ease-out_both] rounded-xl bg-ambi-primary p-5 sm:p-10">
          <Window title="AmbiHire dashboard" className="shadow-float">
            <div className="flex items-center gap-4 rounded-lg bg-ambi-container p-4">
              <MatchRing value={92} size={64} />
              <div>
                <p className="text-sm font-semibold text-ambi-ink">Candidate–job match</p>
                <p className="text-xs text-ambi-muted">Skills and experience aligned</p>
              </div>
            </div>
            <div className="mt-4 space-y-3">
              <Person name="Aarav Sharma" role="Frontend Developer" stage="Interview" />
              <JobCard title="Recommended: Full Stack Engineer" meta="Sample Company · Remote" tag="New" />
            </div>
          </Window>
        </div>
      </div>
    </section>
  );
}
