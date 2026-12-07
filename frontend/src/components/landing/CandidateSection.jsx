import AudienceSection from './AudienceSection.jsx';
import { CandidateMock } from './Mocks.jsx';

const POINTS = [
  ['travel_explore', 'Personalized job discovery'],
  ['account_circle', 'Professional candidate profiles'],
  ['upload_file', 'Resume management'],
  ['checklist', 'Application tracking'],
  ['recommend', 'Relevant job recommendations'],
];

export default function CandidateSection() {
  return (
    <AudienceSection
      id="candidates"
      className="bg-white"
      title="Your Next Opportunity Starts Here"
      text="Discover opportunities that match your skills, experience, and ambitions."
      points={POINTS}
      cta={{ label: 'Explore Jobs', to: '/jobs' }}
      visual={<CandidateMock />}
    />
  );
}
