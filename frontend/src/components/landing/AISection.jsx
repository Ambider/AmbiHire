import MaterialIcon from '../common/MaterialIcon.jsx';
import Reveal from '../common/Reveal.jsx';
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
  <div className="h-full rounded-lg border border-white/10 bg-white/10 p-5 backdrop-blur-sm transition-colors duration-300 hover:border-white/25 hover:bg-white/[0.14]">
    <p className="flex items-center gap-2 text-sm font-semibold text-white">
      <MaterialIcon className="text-white" name={icon} />
      {title}
    </p>
    <div className="mt-3 text-sm leading-relaxed text-white/70">{children}</div>
  </div>
);

export default function AISection() {
  return (
    <section className="relative overflow-hidden bg-ambi-primary py-20 lg:py-24" id="ai">
      <div
        aria-hidden="true"
        className="aura pointer-events-none absolute -right-24 top-0 h-96 w-96 rounded-full bg-white/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="aura pointer-events-none absolute -left-24 bottom-0 h-80 w-80 rounded-full bg-ambi-teal/20 blur-3xl"
        style={{ animationDelay: '-8s' }}
      />
      <div className="relative mx-auto max-w-site px-4 sm:px-6 lg:px-8">
        <SectionHeading
          light
          text="Bring intelligent assistance into your recruitment workflow."
          title="Recruitment Intelligence That Works Smarter"
        />
        <div className="mt-12 grid items-center gap-5 lg:grid-cols-[1fr_auto_1fr_auto_1fr]">
          <Reveal delay={0} variant="left">
            <Panel icon="work" title="Job description">
              Frontend Developer. React, TypeScript, REST APIs, 2+ years of experience.
            </Panel>
          </Reveal>
          <MaterialIcon
            className="mx-auto rotate-90 text-white/80 lg:rotate-0"
            name="arrow_forward"
          />
          <Reveal delay={100} variant="zoom">
            <Panel icon="person" title="Candidate profile">
              Aarav Sharma. React, Node.js, MongoDB. Built and shipped three full-stack projects.
            </Panel>
          </Reveal>
          <MaterialIcon
            className="mx-auto rotate-90 text-white/80 lg:rotate-0"
            name="arrow_forward"
          />
          <Reveal delay={200} variant="right">
            <div className="flex items-center gap-4 rounded-lg bg-white p-5 shadow-float">
              <MatchRing size={64} value={92} />
              <div>
                <p className="text-sm font-bold text-ambi-navy">Strong match</p>
                <p className="text-xs text-ambi-muted">Sample result for illustration</p>
              </div>
            </div>
          </Reveal>
        </div>
        <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CAPABILITIES.map(([icon, label], index) => (
            <Reveal
              as="li"
              className="flex items-center gap-3 rounded-xl border border-white/10 px-4 py-3 text-sm font-medium text-white transition-colors duration-200 hover:border-white/30 hover:bg-white/5"
              delay={(index % 3) * 70}
              key={label}
            >
              <MaterialIcon className="text-white" name={icon} />
              {label}
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
