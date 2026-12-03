export default function Card({ children, className = '', ...props }) {
  return (
    <section
      className={`rounded-lg border border-border bg-white ${className}`}
      {...props}
    >
      {children}
    </section>
  );
}
