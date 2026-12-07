import MaterialIcon from '../common/MaterialIcon.jsx';
import SectionHeading from '../common/SectionHeading.jsx';
import { MatchRing } from './Mocks.jsx';

const CAPABILITIES = [
  ['description', 'Resume intelligence'],
  ['join_inner', 'Candidate-job matching'],
  ['edit_note', 'AI-generated job descriptions'],
  ['summarize', 'Candidate summaries'],
  ['record_voice_over', 'Interview preparation assistance'],
  ['manage_search', 'Semantic candidate search'],
];

const Panel = ({ icon, title, children }) => (
  <div className="rounded-lg border border-white/10 bg-white/10 p-5">
    <p className="flex items-center gap-2 text-sm font-semibold text-white"><MaterialIcon name={icon} className="text-white" />{title}</p>
    <div className="mt-3 text-sm leading-relaxed text-white/70">{children}</div>
  </div>
);

export default function AISection() {
  return (
    <section id="ai" className="bg-ambi-primary py-20 lg:py-24">
      <div className="mx-auto max-w-site px-4 sm:px-6 lg:px-8">
        <SectionHeading light title="Recruitment Intelligence That Works Smarter" text="Bring intelligent assistance into your recruitment workflow." />
        <div className="mt-12 grid items-center gap-5 lg:grid-cols-[1fr_auto_1fr_auto_1fr]">
          <Panel icon="work" title="Job description">Frontend Developer. React, TypeScript, REST APIs, 2+ years of experience.</Panel>
          <MaterialIcon name="arrow_forward" className="mx-auto rotate-90 text-white lg:rotate-0" />
          <Panel icon="person" title="Candidate profile">Aarav Sharma. React, Node.js, MongoDB. Built and shipped three full-stack projects.</Panel>
          <MaterialIcon name="arrow_forward" className="mx-auto rotate-90 text-white lg:rotate-0" />
          <div className="flex items-center gap-4 rounded-lg bg-white p-5">
            <MatchRing value={92} size={64} />
            <div>
              <p className="text-sm font-bold text-ambi-navy">Strong match</p>
              <p className="text-xs text-ambi-muted">Sample result for illustration</p>
            </div>
          </div>
        </div>
        <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CAPABILITIES.map(([icon, label]) => (
            <li key={label} className="flex items-center gap-3 rounded-xl border border-white/10 px-4 py-3 text-sm font-medium text-white">
              <MaterialIcon name={icon} className="text-white" />{label}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
