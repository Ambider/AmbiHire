import AudienceSection from './AudienceSection.jsx';
import { RecruiterMock } from './Mocks.jsx';

const POINTS = [
  ['post_add', 'Job posting management'],
  ['person_search', 'Candidate discovery'],
  ['psychology', 'AI-assisted matching'],
  ['view_kanban', 'Recruitment pipelines'],
  ['event', 'Interview coordination'],
  ['insights', 'Hiring insights'],
];

export default function RecruiterSection() {
  return (
    <AudienceSection
      id="recruiters"
      className="bg-ambi-canvas"
      reverse
      title="Find Talent. Build Exceptional Teams."
      text="Give your recruitment team the tools to discover talent, organize hiring, and make confident decisions."
      points={POINTS}
      cta={{ label: 'Start Hiring', to: '/register' }}
      visual={<RecruiterMock />}
    />
  );
}
