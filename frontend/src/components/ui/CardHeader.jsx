export default function CardHeader({ title, description, icon: Icon, action }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border px-5 py-4">
      <div className="flex min-w-0 items-start gap-3">
        {Icon && (
          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface-secondary text-brand">
            <Icon aria-hidden="true" size={16} />
          </span>
        )}
        <div className="min-w-0">
          <h2 className="font-display text-[15px] font-semibold leading-6 text-ink">
            {title}
          </h2>
          {description && (
            <p className="mt-0.5 text-small text-muted">{description}</p>
          )}
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
