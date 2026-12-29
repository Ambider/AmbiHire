import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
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

function IconInput({ icon: Icon, trailing, ...props }) {
  return (
    <div className="relative">
      <Input
        {...props}
        className={`pl-10 ${trailing ? 'pr-10' : ''}`}
      />
      <Icon
        aria-hidden="true"
        className="pointer-events-none absolute left-3 top-9 text-muted"
        size={18}
      />
      {trailing}
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg aria-hidden="true" className="h-5 w-5" viewBox="0 0 24 24">
      <text
        fill="#CC4E0B"
        fontFamily="Arial, sans-serif"
        fontSize="21"
        fontWeight="700"
        x="2"
        y="20"
      >
        G
      </text>
    </svg>
  );
}

function LinkedInIcon() {
  return (
    <svg aria-hidden="true" className="h-5 w-5" viewBox="0 0 24 24">
      <text
        fill="#CC4E0B"
        fontFamily="Arial, sans-serif"
        fontSize="17"
        fontWeight="700"
        x="2"
        y="19"
      >
        in
      </text>
    </svg>
  );
}

export default function AuthPage({ mode = 'login' }) {
  const isRegister = mode === 'register';
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    role: 'CANDIDATE',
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
      const user = isRegister ? await register(form) : await login(form);
      navigate(dashboardPaths[user.role] || '/', { replace: true });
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
      <section className="flex w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-[#E8E2DC] bg-white shadow-sm md:flex-row">
        <aside className="hidden flex-col justify-between bg-primary p-8 text-white md:flex md:w-2/5 lg:p-10">
          <div>
            <p className="text-xl font-semibold">AmbiHire</p>
            <h2 className="mt-10 text-3xl font-semibold leading-tight">
              Find the right role. Hire the right talent.
            </h2>
          </div>
          <ul className="space-y-5 text-sm text-white/90">
            {[
              'Explore roles that fit your skills',
              'Keep profiles and applications organized',
              'Manage hiring in one workspace',
            ].map((item) => (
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
          <div>
            <h1 className="text-2xl font-semibold text-ink">
              {isRegister ? 'Create your account' : 'Welcome back'}
            </h1>
            <p className="mt-2 text-sm text-muted">
              {isRegister
                ? 'Join AmbiHire to find your next opportunity.'
                : 'Sign in to continue to AmbiHire.'}
            </p>
          </div>

          <div className="mt-6 space-y-3">
            <button
              className="flex w-full items-center justify-center gap-3 rounded-lg border border-[#E8E2DC] bg-white px-4 py-2.5 text-sm font-medium text-ink hover:bg-[#FDF1E8]"
              onClick={() => handleSocialLogin('Google')}
              type="button"
            >
              <GoogleIcon />
              Continue with Google
            </button>
            <button
              className="flex w-full items-center justify-center gap-3 rounded-lg border border-[#E8E2DC] bg-white px-4 py-2.5 text-sm font-medium text-ink hover:bg-[#FDF1E8]"
              onClick={() => handleSocialLogin('LinkedIn')}
              type="button"
            >
              <LinkedInIcon />
              Continue with LinkedIn
            </button>
          </div>

          {notice && (
            <p className="mt-3 text-sm text-muted" role="status">
              {notice}
            </p>
          )}

          <div className="my-5 flex items-center gap-3 text-xs text-muted">
            <span className="h-px flex-1 bg-[#E8E2DC]" />
            <span>or continue with email</span>
            <span className="h-px flex-1 bg-[#E8E2DC]" />
          </div>

          <form className="space-y-4" onSubmit={handleSubmit}>
            {isRegister && (
              <IconInput
                autoComplete="name"
                icon={UserRound}
                id="full-name"
                label="Full Name"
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
                  className="absolute right-2 top-9 rounded p-1 text-muted hover:text-primary"
                  onClick={() => setShowPassword((visible) => !visible)}
                  type="button"
                >
                  {showPassword ? (
                    <EyeOff aria-hidden="true" size={18} />
                  ) : (
                    <Eye aria-hidden="true" size={18} />
                  )}
                </button>
              }
              type={showPassword ? 'text' : 'password'}
              value={form.password}
            />

            {isRegister && (
              <fieldset>
                <legend className="text-sm font-medium text-ink">
                  Account type
                </legend>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {[
                    ['CANDIDATE', 'Candidate'],
                    ['RECRUITER', 'Recruiter'],
                  ].map(([value, label]) => (
                    <label
                      className={`cursor-pointer rounded-lg border px-3 py-2 text-center text-sm font-medium focus-within:ring-2 focus-within:ring-[#F2C5A7]/20 ${
                        form.role === value
                          ? 'border-primary bg-[#FDF1E8] text-primary'
                          : 'border-border text-muted'
                      }`}
                      key={value}
                    >
                      <input
                        checked={form.role === value}
                        className="sr-only"
                        name="role"
                        onChange={updateField}
                        type="radio"
                        value={value}
                      />
                      {label}
                    </label>
                  ))}
                </div>
              </fieldset>
            )}

            {error && (
              <p className="text-sm text-[#9E2105]" role="alert">
                {error}
              </p>
            )}

            <Button className="w-full" disabled={submitting} type="submit">
              {submitting
                ? 'Please wait...'
                : isRegister
                  ? 'Create Account'
                  : 'Sign In'}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-muted">
            {isRegister ? 'Already have an account?' : "Don't have an account?"}{' '}
            <Link
              className="font-medium text-primary hover:text-primary-hover"
              to={isRegister ? '/login' : '/register'}
            >
              {isRegister ? 'Sign in' : 'Register'}
            </Link>
          </p>
        </div>
      </section>
    </div>
  );
}
