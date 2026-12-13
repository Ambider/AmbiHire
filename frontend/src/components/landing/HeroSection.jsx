import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import MaterialIcon from '../common/MaterialIcon.jsx';
import { MatchRing, Person, JobCard, Window } from './Mocks.jsx';

const rise = (delay) => ({ animationDelay: `${delay}s` });

export default function HeroSection() {
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  const onSearch = (e) => {
    e.preventDefault();
    navigate(query.trim() ? `/jobs?q=${encodeURIComponent(query.trim())}` : '/jobs');
  };

  return (
    <section className="relative overflow-hidden bg-ambi-canvas" id="home">
      {/* Soft background texture — same palette, just depth */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-70 [background-image:radial-gradient(circle_at_1px_1px,rgba(15,23,42,0.055)_1px,transparent_0)] [background-size:24px_24px] [mask-image:linear-gradient(to_bottom,black,transparent_88%)]"
      />
      <div
        aria-hidden="true"
        className="aura pointer-events-none absolute -left-24 top-10 h-80 w-80 rounded-full bg-ambi-primary/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="aura pointer-events-none absolute -right-16 top-40 h-72 w-72 rounded-full bg-ambi-teal/10 blur-3xl"
        style={{ animationDelay: '-6s' }}
      />

      <div className="relative mx-auto grid max-w-site grid-cols-1 items-center gap-12 px-4 py-14 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:gap-16 lg:px-8 lg:py-24">
        <div className="min-w-0">
          <p className="hero-rise text-sm font-semibold text-ambi-primary" style={rise(0.05)}>
            The future of smart recruitment
          </p>
          <h1
            className="hero-rise mt-4 font-display text-[38px] font-extrabold leading-[1.06] tracking-tight text-ambi-ink sm:text-6xl lg:text-7xl"
            style={rise(0.12)}
          >
            Find the Right Talent.
            <br />
            Build the Right Future.
          </h1>
          <p
            className="hero-rise mt-6 max-w-xl text-lg leading-relaxed text-ambi-muted"
            style={rise(0.2)}
          >
            One intelligent platform connecting exceptional talent with the right opportunities.
            Simplify hiring, discover potential, and build stronger teams with AmbiHire.
          </p>
          <form
            className="hero-search hero-rise mt-8 flex w-full max-w-xl flex-col gap-2 rounded-2xl border border-ambi-line bg-white p-2 transition-shadow duration-300 sm:flex-row sm:items-center sm:gap-2 sm:rounded-full sm:p-1.5 sm:pl-5"
            onSubmit={onSearch}
            role="search"
            style={rise(0.28)}
          >
            <div className="flex min-w-0 flex-1 items-center gap-2 px-2 sm:px-0">
              <MaterialIcon name="search" className="text-ambi-faint" />
              <label className="sr-only" htmlFor="hero-search">
                Search jobs
              </label>
              <input
                className="w-full min-w-0 flex-1 bg-transparent px-1 py-2.5 text-sm text-ambi-ink outline-none placeholder:text-ambi-faint sm:px-2 sm:py-2"
                id="hero-search"
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search roles, skills or keywords"
                value={query}
              />
            </div>
            <button
              className="hero-search-button h-11 w-full shrink-0 rounded-full bg-ambi-primary px-6 text-sm font-semibold text-white hover:bg-ambi-primary-hover sm:h-10 sm:w-auto"
              type="submit"
            >
              Explore Opportunities
            </button>
          </form>
          <div
            className="hero-rise mt-6 flex flex-wrap items-center gap-x-6 gap-y-3"
            style={rise(0.36)}
          >
            <Link
              className="nudge-on-hover inline-flex items-center gap-1 text-sm font-semibold text-ambi-primary underline underline-offset-4 hover:text-ambi-primary-hover"
              to="/register"
            >
              Start Hiring
              <MaterialIcon className="nudge-arrow text-[18px]" name="arrow_outward" />
            </Link>
            <span className="text-sm text-ambi-muted">
              One platform. Better connections. Smarter hiring.
            </span>
          </div>
        </div>

        <div className="hero-rise relative" style={rise(0.24)}>
          <div
            aria-hidden="true"
            className="absolute -inset-3 rounded-3xl bg-ambi-primary/15 blur-2xl"
          />
          <div className="float-slow relative rounded-xl bg-ambi-primary p-5 shadow-float sm:p-10">
            <Window className="shadow-float" title="AmbiHire dashboard">
              <div className="flex items-center gap-4 rounded-lg bg-ambi-container p-4">
                <MatchRing size={64} value={92} />
                <div>
                  <p className="text-sm font-semibold text-ambi-ink">Candidate–job match</p>
                  <p className="text-xs text-ambi-muted">Skills and experience aligned</p>
                </div>
              </div>
              <div className="mt-4 space-y-3">
                <Person name="Aarav Sharma" role="Frontend Developer" stage="Interview" />
                <JobCard
                  title="Recommended: Full Stack Engineer"
                  meta="Sample Company · Remote"
                  tag="New"
                />
              </div>
            </Window>
          </div>
        </div>
      </div>
    </section>
  );
}
