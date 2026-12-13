export default function FilterPills({ options, value, onChange, label, counts }) {
  return (
    <div
      aria-label={label}
      className="flex flex-wrap gap-2"
      role="group"
    >
      {options.map(([optionValue, optionLabel]) => {
        const active = value === optionValue;
        const count = counts?.[optionValue];
        return (
          <button
            aria-pressed={active}
            className={`shrink-0 whitespace-nowrap rounded-full px-4 py-1.5 text-[13px] font-medium transition-colors ${
              active
                ? 'bg-brand text-white shadow-sm'
                : 'border border-border bg-white text-muted hover:border-faint hover:text-ink'
            }`}
            key={optionValue}
            onClick={() => onChange(optionValue)}
            type="button"
          >
            {optionLabel}
            {typeof count === 'number' && (
              <span className={active ? 'ml-1.5 text-white/70' : 'ml-1.5 text-faint'}>
                {count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
