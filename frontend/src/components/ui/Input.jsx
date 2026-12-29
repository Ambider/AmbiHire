export default function Input({ label, id, className = '', ...props }) {
  return (
    <label className="block text-sm font-medium text-ink" htmlFor={id}>
      {label && <span className="mb-1.5 block">{label}</span>}
      <input
        id={id}
        className={`w-full rounded-lg border border-border bg-white px-3 py-2 text-sm text-ink outline-none focus:border-[#F2C5A7] focus:ring-2 focus:ring-[#F2C5A7]/10 ${className}`}
        {...props}
      />
    </label>
  );
}
