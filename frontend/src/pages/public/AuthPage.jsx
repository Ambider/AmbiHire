import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Briefcase,
  Check,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import Button from '../../components/ui/Button.jsx';
import Logo from '../../components/common/Logo.jsx';
import { useAuth } from '../../context/AuthContext.jsx';

const dashboardPaths = {
  CANDIDATE: '/candidate/dashboard',
  RECRUITER: '/recruiter/dashboard',
  SUPER_ADMIN: '/admin/dashboard',
};

const ROLE_OPTIONS = [
  ['CANDIDATE', 'Candidate', 'Find and apply for jobs', UserRound],
  ['RECRUITER', 'Recruiter', 'Post jobs and hire talent', Briefcase],
];

const PANEL_COPY = {
  login: {
    title: 'Welcome back to smarter hiring.',
    points: ['Pick up where you left off', 'Track applications and interviews', 'Manage your hiring pipeline'],
  },
  register: {
    title: 'Find the right role. Hire the right talent.',
    points: ['Explore roles that fit your skills', 'Keep profiles and applications organized', 'Manage hiring in one workspace'],
  },
};

function FieldLabel({ children, htmlFor }) {
  return (
    <label className="mb-1.5 block text-[12px] font-semibold text-muted" htmlFor={htmlFor}>
      {children}
    </label>
  );
}

function IconInput({ icon: Icon, trailing, id, label, ...props }) {
  return (
    <div>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <div className="relative">
        <Icon
          aria-hidden="true"
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint"
          size={17}
        />
        <input
          className={`field pl-10 ${trailing ? 'pr-11' : ''}`}
          id={id}
          {...props}
        />
        {trailing}
      </div>
    </div>
  );
}

function SocialButton({ label, mark, color, onClick }) {
  return (
    <button
      className="flex h-11 w-full items-center justify-center gap-2.5 rounded-lg border border-border bg-white px-4 text-[13px] font-semibold text-ink transition-colors hover:border-faint hover:bg-surface-secondary"
      onClick={onClick}
      type="button"
    >
      <span aria-hidden="true" className="text-[15px] font-bold leading-none" style={{ color }}>
        {mark}
      </span>
      {label}
    </button>
  );
}

export default function AuthPage({ mode = 'login' }) {
  const isRegister = mode === 'register';
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    role: searchParams.get('role')?.toUpperCase() === 'RECRUITER' ? 'RECRUITER' : 'CANDIDATE',
  });
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setError('');
    setNotice('');
    setShowPassword(false);
  }, [mode]);

  if (user) return <Navigate to={dashboardPaths[user.role] || '/'} replace />;

  const copy = PANEL_COPY[mode];

  function updateField(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  function handleSocialLogin(provider) {
    setNotice(`${provider} sign-in is not connected yet.`);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setNotice('');
    setSubmitting(true);

    try {
      const signedIn = isRegister ? await register(form) : await login(form);
      navigate(dashboardPaths[signedIn.role] || '/', { replace: true });
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          requestError.message ||
          'Something went wrong. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-[calc(100vh-12rem)] items-center justify-center py-2">
      <section className="grid w-full max-w-lg overflow-hidden rounded-2xl border border-border bg-white shadow-card lg:max-w-5xl lg:grid-cols-[0.92fr_1fr]">
        <aside className="relative hidden flex-col overflow-hidden bg-[#0B1B2B] p-8 text-white lg:flex lg:p-10">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-brand/25 blur-2xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-32 -left-16 h-72 w-72 rounded-full bg-accent/15 blur-2xl"
          />
          <div className="relative">
            <Logo light subtitle="Recruitment suite" />
            <h2 className="mt-12 font-display text-[28px] font-bold leading-tight tracking-tight">
              {copy.title}
            </h2>
            <p className="mt-3 max-w-xs text-body leading-6 text-white/60">
              One platform for candidates, recruiters and administrators — with the same data in every role.
            </p>
          </div>
          <ul className="relative mt-12 space-y-4 text-[13px] text-white/85">
            {copy.points.map((item) => (
              <li className="flex items-center gap-3" key={item}>
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent/15 text-accent">
                  <Check aria-hidden="true" size={13} />
                </span>
                {item}
              </li>
            ))}
          </ul>
          <p className="relative mt-auto flex items-center gap-2 border-t border-white/10 pt-5 text-[11px] uppercase tracking-[0.14em] text-white/40">
            <ShieldCheck aria-hidden="true" size={14} />
            Role-based access
          </p>
        </aside>

        <div className="w-full p-6 sm:p-8 lg:p-10">
          <Link
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-muted transition-colors hover:text-brand"
            to="/"
          >
            <ArrowLeft aria-hidden="true" size={15} /> Back to home
          </Link>
          <div className="mt-6">
            <h1 className="font-display text-[24px] font-bold tracking-tight text-ink">
              {isRegister ? 'Create your account' : 'Welcome back'}
            </h1>
            <p className="mt-1.5 text-body text-muted">
              {isRegister
                ? 'Join AmbiHire to find your next opportunity or your next hire.'
                : 'Sign in to continue to AmbiHire.'}
            </p>
          </div>

          <div className="mt-6 grid gap-2.5 sm:grid-cols-2">
            <SocialButton label="Google" mark="G" color="#4285F4" onClick={() => handleSocialLogin('Google')} />
            <SocialButton label="LinkedIn" mark="in" color="#0A66C2" onClick={() => handleSocialLogin('LinkedIn')} />
          </div>

          {notice && <p className="mt-3 rounded-lg bg-surface-secondary px-3 py-2 text-[12px] text-muted" role="status">{notice}</p>}

          <div className="my-5 flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.1em] text-faint">
            <span className="h-px flex-1 bg-border" />
            <span>or continue with email</span>
            <span className="h-px flex-1 bg-border" />
          </div>

          <form className="space-y-4" onSubmit={handleSubmit}>
            {isRegister && (
              <fieldset>
                <legend className="mb-1.5 block text-[12px] font-semibold text-muted">I am a</legend>
                <div className="grid grid-cols-2 gap-2.5">
                  {ROLE_OPTIONS.map(([value, label, hint, Icon]) => {
                    const selected = form.role === value;
                    return (
                      <label
                        className={`flex cursor-pointer flex-col gap-1.5 rounded-lg border p-3 transition-colors ${
                          selected
                            ? 'border-brand bg-brand-tint/70 ring-1 ring-brand/30'
                            : 'border-border hover:border-faint'
                        }`}
                        key={value}
                      >
                        <input
                          checked={selected}
                          className="sr-only"
                          name="role"
                          onChange={updateField}
                          type="radio"
                          value={value}
                        />
                        <span className="flex items-center justify-between">
                          <Icon
                            aria-hidden="true"
                            className={selected ? 'text-brand' : 'text-faint'}
                            size={18}
                          />
                          {selected && <Check aria-hidden="true" className="text-brand" size={15} />}
                        </span>
                        <span className="text-[13px] font-semibold text-ink">{label}</span>
                        <span className="text-[11px] leading-4 text-muted">{hint}</span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            )}

            {isRegister && (
              <IconInput
                autoComplete="name"
                icon={UserRound}
                id="full-name"
                label="Full name"
                name="fullName"
                onChange={updateField}
                placeholder="Your full name"
                required
                value={form.fullName}
              />
            )}
            <IconInput
              autoComplete="email"
              icon={Mail}
              id="email"
              label="Email"
              name="email"
              onChange={updateField}
              placeholder="you@example.com"
              required
              type="email"
              value={form.email}
            />
            <IconInput
              autoComplete={isRegister ? 'new-password' : 'current-password'}
              icon={LockKeyhole}
              id="password"
              label="Password"
              name="password"
              onChange={updateField}
              placeholder="Enter your password"
              required
              trailing={
                <button
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-faint transition-colors hover:bg-surface-secondary hover:text-ink"
                  onClick={() => setShowPassword((visible) => !visible)}
                  type="button"
                >
                  {showPassword ? <EyeOff aria-hidden="true" size={17} /> : <Eye aria-hidden="true" size={17} />}
                </button>
              }
              type={showPassword ? 'text' : 'password'}
              value={form.password}
            />

            {error && (
              <p className="rounded-lg bg-status-danger-bg px-3 py-2 text-[12px] font-medium text-status-danger-text" role="alert">
                {error}
              </p>
            )}

            <Button className="w-full" disabled={submitting} size="lg" type="submit">
              {submitting ? 'Please wait...' : isRegister ? 'Create account' : 'Sign in'}
            </Button>
          </form>

          {!isRegister && !import.meta.env.VITE_API_URL && (
            <p className="mt-4 rounded-lg border border-border bg-surface-secondary/60 p-3 text-[11px] leading-5 text-muted">
              Demo logins (password: <span className="font-semibold text-ink">password</span>): candidate@ambihire.local, recruiter@ambihire.local, admin@ambihire.local
            </p>
          )}

          <p className="mt-6 text-center text-body text-muted">
            {isRegister ? 'Already have an account?' : "Don't have an account?"}{' '}
            <Link className="font-semibold text-brand hover:text-brand-hover" to={isRegister ? '/login' : '/register'}>
              {isRegister ? 'Sign in' : 'Register'}
            </Link>
          </p>
        </div>
      </section>
    </div>
  );
}
