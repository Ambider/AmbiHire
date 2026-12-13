import Button from '../common/Button.jsx';
import Reveal from '../common/Reveal.jsx';

export default function CTASection() {
  return (
    <section className="relative overflow-hidden bg-ambi-primary py-20 lg:py-24">
      <div
        aria-hidden="true"
        className="aura pointer-events-none absolute -left-20 -top-20 h-72 w-72 rounded-full bg-white/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="aura pointer-events-none absolute -bottom-24 -right-16 h-80 w-80 rounded-full bg-white/10 blur-3xl"
        style={{ animationDelay: '-7s' }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-40 [background-image:radial-gradient(circle_at_1px_1px,rgba(255,255,255,0.18)_1px,transparent_0)] [background-size:26px_26px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_72%)]"
      />
      <div className="relative mx-auto max-w-3xl px-4 text-center sm:px-6">
        <Reveal variant="zoom">
          <h2 className="font-display text-3xl font-extrabold leading-tight text-white sm:text-5xl">
            Your Next Great Connection Starts with AmbiHire.
          </h2>
          <p className="mt-5 text-lg leading-relaxed text-white/75">
            Whether you're searching for your next opportunity or building your next great team,
            AmbiHire brings you closer to the right connection.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Button to="/jobs" variant="light">
              Find Opportunities
            </Button>
            <Button to="/register" variant="outlineLight">
              Start Hiring
            </Button>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
