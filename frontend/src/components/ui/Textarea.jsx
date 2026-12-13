export default function Textarea({ label, hint, id, className = '', ...props }) {
  return (
    <label className="block text-left" htmlFor={id}>
      {label && (
        <span className="mb-1.5 block text-[12px] font-semibold text-muted">
          {label}
        </span>
      )}
      <textarea id={id} className={`textarea-field ${className}`} {...props} />
      {hint && <span className="mt-1.5 block text-small text-faint">{hint}</span>}
    </label>
  );
}
