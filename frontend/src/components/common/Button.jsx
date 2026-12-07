import { Link } from 'react-router-dom';

const variants = {
  primary: 'bg-ambi-primary text-white hover:bg-ambi-primary-hover',
  secondary: 'border border-ambi-navy/30 bg-white text-ambi-navy hover:border-ambi-navy',
  light: 'bg-white text-ambi-navy hover:bg-white/90',
  outlineLight: 'border border-white/40 text-white hover:bg-white/10',
};

export default function Button({ to, variant = 'primary', className = '', children, ...rest }) {
  const cls = `inline-flex h-12 items-center justify-center gap-2 rounded-full px-7 text-sm font-semibold transition-colors ${variants[variant]} ${className}`;
  if (to?.startsWith('#')) return <a href={to} className={cls} {...rest}>{children}</a>;
  if (to) return <Link to={to} className={cls} {...rest}>{children}</Link>;
  return <button type="button" className={cls} {...rest}>{children}</button>;
}
