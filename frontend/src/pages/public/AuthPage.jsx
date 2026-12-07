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
  UserRound,
} from 'lucide-react';
import Button from '../../components/ui/Button.jsx';
import Input from '../../components/ui/Input.jsx';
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

function IconInput({ icon: Icon, trailing, ...props }) {
  return (
    <div className="relative">
      <Input {...props} className={`pl-10 ${trailing ? 'pr-10' : ''}`} />
      <Icon aria-hidden="true" className="pointer-events-none absolute left-3 top-9 text-muted" size={18} />
      {trailing}
    </div>
  );
}

function SocialButton({ label, mark, color, onClick }) {
  return (
    <button
      className="flex w-full items-center justify-center gap-3 rounded-full border border-ambi-line bg-white px-4 py-2.5 text-sm font-semibold text-ambi-ink transition-colors hover:border-ambi-faint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ambi-primary"
      onClick={onClick}
      type="button"
    >
      <span aria-hidden="true" className="text-base font-bold" style={{ color }}>{mark}</span>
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
    <div className="flex min-h-[calc(100vh-11rem)] items-center justify-center py-4">
      <section className="flex w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-ambi-line bg-white md:flex-row">
        <aside className="hidden flex-col justify-between bg-ambi-primary p-8 text-white md:flex md:w-2/5 lg:p-10">
          <div>
            <p className="font-display text-xl font-bold">AmbiHire</p>
            <h2 className="mt-10 font-display text-3xl font-bold leading-tight">{copy.title}</h2>
          </div>
          <ul className="space-y-5 text-sm text-white/90">
            {copy.points.map((item) => (
              <li className="flex items-center gap-3" key={item}>
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-white/40">
                  <Check aria-hidden="true" size={14} />
                </span>
                {item}
              </li>
            ))}
          </ul>
        </aside>

        <div className="w-full p-6 sm:p-8 md:w-3/5 lg:p-10">
          <Link to="/" className="inline-flex items-center gap-1 text-sm font-medium text-ambi-muted hover:text-ambi-primary">
            <ArrowLeft aria-hidden="true" size={16} /> Back to home
          </Link>
          <div className="mt-5">
            <h1 className="font-display text-2xl font-bold text-ambi-ink">
              {isRegister ? 'Create your account' : 'Welcome back'}
            </h1>
            <p className="mt-2 text-sm text-ambi-muted">
              {isRegister ? 'Join AmbiHire to find your next opportunity or your next hire.' : 'Sign in to continue to AmbiHire.'}
            </p>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <SocialButton label="Google" mark="G" color="#4285F4" onClick={() => handleSocialLogin('Google')} />
            <SocialButton label="LinkedIn" mark="in" color="#0A66C2" onClick={() => handleSocialLogin('LinkedIn')} />
          </div>

          {notice && <p className="mt-3 text-sm text-ambi-muted" role="status">{notice}</p>}

          <div className="my-5 flex items-center gap-3 text-xs text-ambi-faint">
            <span className="h-px flex-1 bg-ambi-line" />
            <span>or continue with email</span>
            <span className="h-px flex-1 bg-ambi-line" />
          </div>

          <form className="space-y-4" onSubmit={handleSubmit}>
            {isRegister && (
              <fieldset>
                <legend className="text-sm font-medium text-ambi-ink">I am a</legend>
                <div className="mt-2 grid grid-cols-2 gap-3">
                  {ROLE_OPTIONS.map(([value, label, hint, Icon]) => (
                    <label
                      className={`flex cursor-pointer flex-col gap-1 rounded-lg border p-3 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ambi-primary ${
                        form.role === value ? 'border-ambi-primary bg-ambi-primary/5' : 'border-ambi-line hover:border-ambi-faint'
                      }`}
                      key={value}
                    >
                      <input checked={form.role === value} className="sr-only" name="role" onChange={updateField} type="radio" value={value} />
                      <Icon aria-hidden="true" size={20} className={form.role === value ? 'text-ambi-primary' : 'text-ambi-muted'} />
                      <span className="text-sm font-semibold text-ambi-ink">{label}</span>
                      <span className="text-xs text-ambi-muted">{hint}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            )}

            {isRegister && (
              <IconInput autoComplete="name" icon={UserRound} id="full-name" label="Full Name" name="fullName" onChange={updateField} placeholder="Your full name" required value={form.fullName} />
            )}
            <IconInput autoComplete="email" icon={Mail} id="email" label="Email" name="email" onChange={updateField} placeholder="you@example.com" required type="email" value={form.email} />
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
                  className="absolute right-2 top-9 rounded p-1 text-muted hover:text-primary"
                  onClick={() => setShowPassword((visible) => !visible)}
                  type="button"
                >
                  {showPassword ? <EyeOff aria-hidden="true" size={18} /> : <Eye aria-hidden="true" size={18} />}
                </button>
              }
              type={showPassword ? 'text' : 'password'}
              value={form.password}
            />

            {error && <p className="text-sm text-red-700" role="alert">{error}</p>}

            <Button className="w-full" disabled={submitting} type="submit">
              {submitting ? 'Please wait...' : isRegister ? 'Create Account' : 'Sign In'}
            </Button>
          </form>

          {!isRegister && !import.meta.env.VITE_API_URL && (
            <p className="mt-4 rounded-lg bg-ambi-canvas p-3 text-xs text-ambi-muted">
              Demo logins (password: <span className="font-semibold">password</span>): candidate@ambihire.local, recruiter@ambihire.local, admin@ambihire.local
            </p>
          )}

          <p className="mt-6 text-center text-sm text-ambi-muted">
            {isRegister ? 'Already have an account?' : "Don't have an account?"}{' '}
            <Link className="font-semibold text-ambi-primary hover:text-ambi-primary-hover" to={isRegister ? '/login' : '/register'}>
              {isRegister ? 'Sign in' : 'Register'}
            </Link>
          </p>
        </div>
      </section>
    </div>
  );
}
