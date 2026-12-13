import MaterialIcon from '../common/MaterialIcon.jsx';

export function MatchRing({ value = 92, size = 56 }) {
  const r = 22;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={`Sample match score ${value}%`}>
      <svg viewBox="0 0 56 56" className="-rotate-90">
        <circle cx="28" cy="28" fill="none" r={r} stroke="#E5EAF0" strokeWidth="5" />
        <circle
          className="match-ring-progress"
          cx="28"
          cy="28"
          fill="none"
          r={r}
          stroke="#0F9D91"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - value / 100)}
          strokeLinecap="round"
          strokeWidth="5"
          style={{ '--ring-dash': c, '--ring-offset': c * (1 - value / 100) }}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-xs font-bold text-ambi-navy">{value}%</span>
    </div>
  );
}

export function Window({ title, children, className = '' }) {
  return (
    <div className={`overflow-hidden rounded-lg border border-ambi-line bg-white shadow-float ${className}`}>
      <div className="flex items-center gap-2 border-b border-ambi-line bg-ambi-canvas px-4 py-3">
        <span className="h-2.5 w-2.5 rounded-full bg-ambi-line" /><span className="h-2.5 w-2.5 rounded-full bg-ambi-line" /><span className="h-2.5 w-2.5 rounded-full bg-ambi-line" />
        <span className="ml-2 text-xs font-medium text-ambi-muted">{title}</span>
        <span className="ml-auto rounded-full bg-white px-2 py-0.5 text-[10px] font-medium text-ambi-muted">Sample preview</span>
      </div>
      <div className="p-4 sm:p-5">{children}</div>
    </div>
  );
}

const STAGES = { Applied: 'bg-ambi-blue/15 text-ambi-blue', Interview: 'bg-ambi-teal/15 text-ambi-teal', Offer: 'bg-green-600/15 text-green-700' };

export function Person({ name, role, stage, score }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-ambi-line p-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ambi-navy text-xs font-bold text-white">{name.split(' ').map((n) => n[0]).join('')}</span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-ambi-navy">{name}</p>
        <p className="truncate text-xs text-ambi-muted">{role}</p>
      </div>
      {stage && <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${STAGES[stage]}`}>{stage}</span>}
      {score && <MatchRing value={score} size={44} />}
    </div>
  );
}

export function JobCard({ title, meta, tag }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-ambi-line p-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-ambi-blue/10 text-ambi-blue"><MaterialIcon name="work" className="text-[20px]" /></span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-ambi-navy">{title}</p>
        <p className="truncate text-xs text-ambi-muted">{meta}</p>
      </div>
      <span className="hidden rounded-full bg-ambi-teal/10 px-2.5 py-1 text-[11px] font-semibold text-ambi-teal sm:inline">{tag}</span>
      <MaterialIcon name="bookmark" className="text-ambi-muted" />
    </div>
  );
}

export function CandidateMock() {
  return (
    <Window title="Job discovery">
      <div className="flex items-center gap-2 rounded-xl border border-ambi-line px-3 py-2.5 text-sm text-ambi-muted"><MaterialIcon name="search" />Search roles or skills</div>
      <div className="mt-3 flex flex-wrap gap-2">
        {['React', 'Node.js', 'Remote', 'Full-time'].map((c) => <span key={c} className="rounded-full bg-ambi-canvas px-3 py-1 text-xs font-medium text-ambi-ink">{c}</span>)}
      </div>
      <div className="mt-4 space-y-3">
        <JobCard title="Frontend Developer" meta="Sample Company · Remote" tag="Strong match" />
        <JobCard title="Full Stack Engineer" meta="Sample Company · Hybrid" tag="Good match" />
        <JobCard title="Product Designer" meta="Sample Company · On-site" tag="Good match" />
      </div>
    </Window>
  );
}

export function RecruiterMock() {
  const bars = [['Applied', 'w-full'], ['Interview', 'w-2/3'], ['Offer', 'w-1/4']];
  return (
    <Window title="Hiring pipeline">
      <div className="space-y-3">
        <Person name="Aarav Sharma" role="Frontend Developer" stage="Interview" />
        <Person name="Meera Iyer" role="Full Stack Engineer" stage="Applied" />
        <Person name="Kabir Singh" role="Backend Engineer" stage="Offer" />
      </div>
      <div className="mt-5 space-y-2" aria-label="Sample pipeline funnel">
        {bars.map(([label, w]) => (
          <div key={label} className="flex items-center gap-3 text-xs text-ambi-muted">
            <span className="w-16">{label}</span>
            <span className="h-2.5 flex-1 rounded-full bg-ambi-canvas"><span className={`block h-full rounded-full bg-ambi-teal ${w}`} /></span>
          </div>
        ))}
      </div>
    </Window>
  );
}
