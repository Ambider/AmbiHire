import MaterialIcon from '../common/MaterialIcon.jsx';

const ITEMS = [
  ['person_search', 'Smarter Candidate Discovery'],
  ['join_inner', 'Intelligent Job Matching'],
  ['account_tree', 'Streamlined Hiring'],
  ['monitoring', 'Data-Driven Decisions'],
];

export default function TrustStrip() {
  return (
    <section aria-label="Platform values" className="border-y border-ambi-line bg-white">
      <ul className="mx-auto grid max-w-site grid-cols-2 gap-y-6 px-4 py-8 sm:px-6 lg:grid-cols-4 lg:divide-x lg:divide-ambi-line lg:px-8">
        {ITEMS.map(([icon, label]) => (
          <li key={label} className="flex items-center justify-center gap-3 px-2 text-sm font-semibold text-ambi-navy">
            <MaterialIcon name={icon} className="text-[26px] text-ambi-primary" />{label}
          </li>
        ))}
      </ul>
    </section>
  );
}
