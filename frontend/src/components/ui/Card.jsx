export default function Card({ children, className = '', ...props }) {
  return (
    <section
      className={`rounded-xl border border-border bg-surface shadow-card ${className}`}
      {...props}
    >
      {children}
    </section>
  );
}
