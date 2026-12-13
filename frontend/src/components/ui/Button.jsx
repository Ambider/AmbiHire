import { Link } from 'react-router-dom';

const variants = {
  primary:
    'bg-brand text-white shadow-sm hover:bg-brand-hover disabled:bg-surface-secondary disabled:text-faint disabled:shadow-none',
  secondary:
    'border border-border bg-white text-ink hover:border-faint hover:bg-surface-secondary',
  soft: 'bg-brand-tint text-brand hover:bg-brand/10',
  ghost: 'text-muted hover:bg-surface-secondary hover:text-ink',
  accent: 'bg-accent text-white shadow-sm hover:bg-accent-hover disabled:bg-surface-secondary disabled:text-faint',
  danger:
    'border border-status-danger-bg bg-status-danger-bg text-status-danger-text hover:bg-[#f9dcdc]',
};

const sizes = {
  sm: 'h-9 gap-1.5 px-3 text-[13px]',
  md: 'h-10 gap-2 px-4 text-sm',
  lg: 'h-11 gap-2 px-5 text-sm',
  icon: 'h-10 w-10 justify-center',
};

const base =
  'inline-flex select-none items-center justify-center rounded-lg font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-70';

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  to,
  href,
  type = 'button',
  ...props
}) {
  const cls = `${base} ${variants[variant] || variants.primary} ${sizes[size] || sizes.md} ${className}`;

  if (to) {
    return (
      <Link className={cls} to={to} {...props}>
        {children}
      </Link>
    );
  }

  if (href) {
    return (
      <a className={cls} href={href} {...props}>
        {children}
      </a>
    );
  }

  return (
    <button className={cls} type={type} {...props}>
      {children}
    </button>
  );
}
