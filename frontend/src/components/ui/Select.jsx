export default function Select({ label, hint, id, className = '', children, ...props }) {
  return (
    <label className="block text-left" htmlFor={id}>
      {label && (
        <span className="mb-1.5 block text-[12px] font-semibold text-muted">
          {label}
        </span>
      )}
      <div className="relative">
        <select id={id} className={`field appearance-none pr-9 ${className}`} {...props}>
          {children}
        </select>
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint"
          fill="none"
          viewBox="0 0 20 20"
        >
          <path
            d="M6 8l4 4 4-4"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.6"
          />
        </svg>
      </div>
      {hint && <span className="mt-1.5 block text-small text-faint">{hint}</span>}
    </label>
  );
}
