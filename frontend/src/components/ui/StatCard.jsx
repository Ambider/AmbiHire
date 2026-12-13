const chipTones = {
  brand: 'bg-brand-tint text-brand',
  accent: 'bg-accent-tint text-accent-hover',
  success: 'bg-status-success-bg text-status-success-text',
  warning: 'bg-status-warning-bg text-status-warning-text',
  neutral: 'bg-surface-secondary text-muted',
};

export default function StatCard({
  label,
  value,
  icon: Icon,
  hint,
  hintIcon: HintIcon,
  tone = 'brand',
}) {
  return (
    <div className="rounded-xl border border-border bg-surface p-5 shadow-card">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[13px] font-semibold text-muted">{label}</p>
        {Icon && (
          <span
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${chipTones[tone] || chipTones.brand}`}
          >
            <Icon aria-hidden="true" size={18} />
          </span>
        )}
      </div>
      <p className="mt-3 font-sans text-[30px] font-bold leading-none tracking-[-0.02em] text-ink">
        {value}
      </p>
      {hint && (
        <p className="mt-3 flex items-center gap-1.5 text-small text-faint">
          {HintIcon && <HintIcon aria-hidden="true" size={13} />}
          {hint}
        </p>
      )}
    </div>
  );
}
