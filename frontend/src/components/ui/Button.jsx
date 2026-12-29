export default function Button({
  children,
  variant = 'primary',
  className = '',
  ...props
}) {
  const styles = {
    primary: 'bg-primary text-white hover:bg-primary-hover',
    secondary: 'border border-border bg-white text-ink hover:bg-[#FDF1E8]',
  };

  return (
    <button
      className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:bg-[#E8E2DC] disabled:text-[#91867F] disabled:opacity-100 ${styles[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
