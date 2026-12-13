const tones = {
  neutral: 'bg-surface-secondary text-status-neutral-text ring-border',
  info: 'bg-status-info-bg text-status-info-text ring-status-info-bg',
  success: 'bg-status-success-bg text-status-success-text ring-status-success-bg',
  warning: 'bg-status-warning-bg text-status-warning-text ring-status-warning-bg',
  danger: 'bg-status-danger-bg text-status-danger-text ring-status-danger-bg',
  accent: 'bg-accent-tint text-accent-hover ring-accent-tint',
  brand: 'bg-brand-tint text-brand ring-brand-tint',
};

const dotTones = {
  neutral: 'bg-status-neutral',
  info: 'bg-brand',
  success: 'bg-status-success',
  warning: 'bg-status-warning',
  danger: 'bg-status-danger-text',
  accent: 'bg-accent',
  brand: 'bg-brand',
};

// Existing data values map to a tone; anything unknown falls back to neutral.
const statusTones = {
  OPEN: 'success',
  ACTIVE: 'success',
  HIRED: 'success',
  COMPLETED: 'success',
  APPROVED: 'success',
  APPLIED: 'info',
  SHORTLISTED: 'brand',
  INTERVIEW: 'warning',
  SCHEDULED: 'warning',
  PENDING: 'warning',
  REJECTED: 'danger',
  CANCELLED: 'danger',
  DECLINED: 'danger',
  CLOSED: 'neutral',
  INACTIVE: 'neutral',
  DRAFT: 'neutral',
  CANDIDATE: 'info',
  RECRUITER: 'accent',
  SUPER_ADMIN: 'neutral',
  ADMIN: 'neutral',
};

function formatLabel(value) {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  if (!/^[A-Z0-9_\s]+$/.test(trimmed) || trimmed.length < 3) return value;
  return trimmed
    .split(/[_\s]+/)
    .map((word) => word.charAt(0) + word.slice(1).toLowerCase())
    .join(' ');
}

export default function Badge({
  children,
  tone,
  dot = false,
  className = '',
}) {
  const key = typeof children === 'string' ? children.trim().toUpperCase() : '';
  const resolved = tone || statusTones[key] || 'neutral';

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold leading-none ring-1 ring-inset ${tones[resolved] || tones.neutral} ${className}`}
    >
      {dot && (
        <span
          aria-hidden="true"
          className={`h-1.5 w-1.5 rounded-full ${dotTones[resolved] || dotTones.neutral}`}
        />
      )}
      {formatLabel(children)}
    </span>
  );
}
