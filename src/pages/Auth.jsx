import { useEffect, useState } from 'react';
import { ArrowLeft, BookOpen, CalendarDays, CheckCircle2 } from 'lucide-react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import ArchCard from '../components/ui/ArchCard.jsx';
import MonoBadge from '../components/ui/MonoBadge.jsx';
import StudyMateLogo from '../components/ui/StudyMateLogo.jsx';
import { useAuth } from '../hooks/useAuth.js';

const studyFeatures = [
  {
    icon: BookOpen,
    title: 'Keep your place',
    description: 'Track reading progress and return to the page or chapter you reached.',
  },
  {
    icon: CalendarDays,
    title: 'Plan a realistic week',
    description: 'Organize study blocks, assignments, and gentle reminders.',
  },
  {
    icon: CheckCircle2,
    title: 'See your progress',
    description: 'Bring your reading, tasks, and focused study time together.',
  },
];

const inputClassName =
  'h-11 w-full rounded-xl border border-[var(--border-color)] bg-white px-3 text-sm text-[var(--text-primary)] outline-none transition focus:border-[var(--primary-purple)] focus:ring-2 focus:ring-[var(--primary-purple)]/15';

export default function Auth() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { signIn, signUp, resendSignupConfirmation, user } = useAuth();
  const [mode, setMode] = useState(
    () => searchParams.get('mode') === 'signup' ? 'signup' : 'signin',
  );
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [showResend, setShowResend] = useState(false);
  const isSignUp = mode === 'signup';
  const from = location.state?.from;
  const destination = from
    ? `${from.pathname || '/dashboard'}${from.search || ''}${from.hash || ''}`
    : '/dashboard';

  useEffect(() => {
    if (user) navigate(destination, { replace: true });
  }, [destination, navigate, user]);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setNotice('');

    if (isSignUp && !fullName.trim()) {
      setError('Enter your name.');
      return;
    }

    if (isSignUp && password !== confirmPassword) {
      setError('Your passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const { data, error: authError } = isSignUp
        ? await signUp(email.trim(), password, fullName.trim())
        : await signIn(email.trim(), password);

      if (authError) throw authError;

      if (isSignUp && !data.session) {
        setNotice('Account created. Check your email to confirm it, then sign in.');
        setShowResend(true);
      } else {
        navigate(destination, { replace: true });
      }
    } catch (authError) {
      setError(authError.message || 'Authentication failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  function changeMode(nextMode) {
    setMode(nextMode);
    setError('');
    setNotice('');
    setConfirmPassword('');
    setShowResend(false);
  }

  async function resendConfirmation() {
    setError('');
    setNotice('');
    setResending(true);
    try {
      const { error: resendError } = await resendSignupConfirmation(email.trim());
      if (resendError) throw resendError;
      setNotice('A new confirmation email has been sent.');
    } catch (resendError) {
      setError(resendError.message || 'Could not resend the confirmation email.');
    } finally {
      setResending(false);
    }
  }

  return (
    <main className="bg-grid-paper-subtle min-h-screen px-4 py-5 text-[var(--text-primary)] sm:px-6 sm:py-8">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8 flex items-center justify-between gap-4">
          <Link to="/" aria-label="StudyMate home" className="rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--primary-purple)]">
            <StudyMateLogo size={34} />
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold text-[var(--text-secondary)] transition hover:bg-white hover:text-[var(--primary-purple)]"
          >
            <ArrowLeft size={14} />
            Back to home
          </Link>
        </header>

        <div className="grid items-stretch gap-5 lg:grid-cols-[1.05fr_0.95fr] lg:gap-7">
          <section aria-labelledby="auth-intro-title">
            <ArchCard
              tone="lavender"
              hairlines
              dotColor="var(--primary-purple)"
              className="flex h-full min-h-[440px] flex-col justify-between overflow-hidden p-6 sm:p-9"
            >
              <div>
                <MonoBadge tone="lavender" dot>StudyMate workspace</MonoBadge>
                <h1
                  id="auth-intro-title"
                  className="mt-6 max-w-lg text-3xl font-extrabold leading-tight tracking-[-0.04em] text-[var(--text-primary)] sm:text-4xl"
                >
                  Make space for the work that matters.
                </h1>
                <p className="mt-4 max-w-lg text-sm leading-relaxed text-[var(--text-primary)]/70">
                  A calm place to organize your reading, plan study sessions, and keep track of what you have accomplished.
                </p>
              </div>

              <ul className="mt-9 divide-y divide-[var(--soft-lavender)] border-y border-[var(--soft-lavender)]">
                {studyFeatures.map(({ icon: Icon, title, description }) => (
                  <li key={title} className="flex gap-3 py-4 first:pt-4">
                    <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[var(--soft-lavender)] bg-white text-[var(--primary-purple)]">
                      <Icon size={16} />
                    </span>
                    <span>
                      <span className="block text-xs font-bold text-[var(--text-primary)]">{title}</span>
                      <span className="mt-1 block text-xs leading-relaxed text-[var(--text-primary)]/65">{description}</span>
                    </span>
                  </li>
                ))}
              </ul>

              <p className="font-mono-label mt-6 text-[9px] text-[var(--text-secondary)]">
                READ · PLAN · REFLECT
              </p>
            </ArchCard>
          </section>

          <section className="flex items-center" aria-labelledby="auth-form-title">
            <ArchCard className="mx-auto w-full max-w-xl space-y-6 p-6 sm:p-8">
              <div className="inline-flex rounded-full border border-[var(--border-color)] bg-[var(--pale-lavender)]/65 p-1">
                <button
                  type="button"
                  aria-pressed={!isSignUp}
                  onClick={() => changeMode('signin')}
                  className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                    !isSignUp
                      ? 'bg-white text-[var(--primary-purple)] shadow-sm'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  Sign in
                </button>
                <button
                  type="button"
                  aria-pressed={isSignUp}
                  onClick={() => changeMode('signup')}
                  className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                    isSignUp
                      ? 'bg-white text-[var(--primary-purple)] shadow-sm'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  Create account
                </button>
              </div>

              <div>
                <p className="font-mono-label text-[10px] font-semibold text-[var(--primary-purple)]">
                  {isSignUp ? 'YOUR STUDY DESK STARTS HERE' : 'GOOD TO HAVE YOU BACK'}
                </p>
                <h2 id="auth-form-title" className="mt-2 text-2xl font-extrabold tracking-[-0.03em] text-[var(--text-primary)]">
                  {isSignUp ? 'Create your account' : 'Welcome back'}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                  {isSignUp
                    ? 'Create a private study workspace that stays in sync across your devices.'
                    : 'Sign in to continue to your StudyMate workspace.'}
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                {isSignUp && (
                  <div>
                    <label htmlFor="full-name" className="mb-1.5 block text-xs font-semibold text-[var(--text-primary)]">
                      Full name
                    </label>
                    <input
                      id="full-name"
                      name="name"
                      type="text"
                      autoComplete="name"
                      maxLength={80}
                      required
                      value={fullName}
                      onChange={(event) => setFullName(event.target.value)}
                      className={inputClassName}
                      placeholder="How should we address you?"
                    />
                  </div>
                )}

                <div>
                  <label htmlFor="email" className="mb-1.5 block text-xs font-semibold text-[var(--text-primary)]">
                    Email address
                  </label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    className={inputClassName}
                    placeholder="you@example.com"
                  />
                </div>

                <div className={isSignUp ? 'grid gap-4 sm:grid-cols-2' : ''}>
                  <div>
                    <label htmlFor="password" className="mb-1.5 block text-xs font-semibold text-[var(--text-primary)]">
                      Password
                    </label>
                    <input
                      id="password"
                      name="password"
                      type="password"
                      autoComplete={isSignUp ? 'new-password' : 'current-password'}
                      minLength={8}
                      required
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      className={inputClassName}
                      placeholder={isSignUp ? 'At least 8 characters' : 'Your password'}
                    />
                    {isSignUp && (
                      <p className="mt-1.5 text-[10px] leading-relaxed text-[var(--text-secondary)]">
                        Use at least 8 characters.
                      </p>
                    )}
                  </div>

                  {isSignUp && (
                    <div>
                      <label htmlFor="confirm-password" className="mb-1.5 block text-xs font-semibold text-[var(--text-primary)]">
                        Confirm password
                      </label>
                      <input
                        id="confirm-password"
                        name="confirm-password"
                        type="password"
                        autoComplete="new-password"
                        minLength={8}
                        required
                        value={confirmPassword}
                        onChange={(event) => setConfirmPassword(event.target.value)}
                        className={inputClassName}
                        placeholder="Enter it again"
                      />
                    </div>
                  )}
                </div>

                {isSignUp && (
                  <p className="rounded-xl bg-[var(--pale-lavender)]/65 px-3.5 py-3 text-xs leading-relaxed text-[var(--text-primary)]/70">
                    Your study data stays private to your account. The first time you sign in, you can choose whether to import StudyMate data already saved in this browser.
                  </p>
                )}

                {error && <p role="alert" className="text-xs font-medium text-[#9A3434]">{error}</p>}
                {notice && <p role="status" className="rounded-xl bg-[var(--pale-lavender)] px-3.5 py-3 text-xs leading-relaxed text-[var(--primary-purple)]">{notice}</p>}
                {showResend && (
                  <button
                    type="button"
                    onClick={resendConfirmation}
                    disabled={resending}
                    className="cursor-pointer text-xs font-semibold text-[var(--primary-purple)] hover:underline disabled:cursor-wait disabled:opacity-60"
                  >
                    {resending ? 'Sending…' : 'Resend confirmation email'}
                  </button>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex h-11 w-full cursor-pointer items-center justify-center rounded-full bg-[var(--primary-purple)] px-5 text-xs font-semibold text-white transition hover:bg-[var(--text-primary)] disabled:cursor-wait disabled:opacity-60"
                >
                  {submitting
                    ? 'Please wait…'
                    : isSignUp
                      ? 'Create my account'
                      : 'Sign in to StudyMate'}
                </button>
              </form>

              <p className="text-center text-xs text-[var(--text-secondary)]">
                {isSignUp ? 'Already have an account?' : 'New to StudyMate?'}{' '}
                <button
                  type="button"
                  onClick={() => changeMode(isSignUp ? 'signin' : 'signup')}
                  className="cursor-pointer font-semibold text-[var(--primary-purple)] hover:underline"
                >
                  {isSignUp ? 'Sign in' : 'Create an account'}
                </button>
              </p>
            </ArchCard>
          </section>
        </div>
      </div>
    </main>
  );
}
