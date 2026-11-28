import { ArrowLeft, ArrowRight, CheckCircle2, LogIn, Mail, UserPlus } from 'lucide-react';
import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import BrandLogo from '../components/BrandLogo';
import MistakeCategoryLabel, { getCategoryMeta } from '../components/MistakeCategoryIndicator';
import ThemeToggle from '../components/ThemeToggle';
import { useAuth } from '../context/AuthContext';
import { useProfile } from '../context/ProfileContext';

const PREVIEW_PATTERNS = [
  { category: 'Formula / Sign Slip', share: 38, marks: 22 },
  { category: 'Conceptual Gap', share: 22, marks: 13 },
  { category: 'Calculation Error', share: 21, marks: 12 },
  { category: 'Time Pressure', share: 19, marks: 11 },
];

export default function LandingLoginPage() {
  const navigate = useNavigate();
  const authPanelRef = useRef(null);
  const emailInputRef = useRef(null);

  const {
    user,
    authBusy,
    authError,
    setAuthError,
    enterDemoMode,
    signInWithEmail,
    signUpWithEmail,
    signInWithGoogle,
    sendPasswordReset,
    signOutUser,
  } = useAuth();
  const { isProfileReady, needsOnboarding } = useProfile();

  const signedInDestination = needsOnboarding ? '/onboarding' : '/app';
  const signedInLabel = !isProfileReady
    ? 'Checking profile...'
    : needsOnboarding
      ? 'Continue Setup'
      : 'Open Workspace';

  const [mode, setMode] = useState('signin'); // 'signin' | 'signup'
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [resetOpen, setResetOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetBusy, setResetBusy] = useState(false);
  const [resetError, setResetError] = useState('');
  const [resetSuccess, setResetSuccess] = useState('');

  const handleExploreDemo = () => {
    enterDemoMode();
    navigate('/app');
  };

  const handleNavigateToSignIn = () => {
    setMode('signin');
    setResetOpen(false);
    setResetError('');
    setResetSuccess('');
    setAuthError('');

    if (authPanelRef.current) {
      authPanelRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    window.setTimeout(() => {
      emailInputRef.current?.focus({ preventScroll: true });
    }, 250);
  };

  const handleOpenReset = () => {
    setAuthError('');
    setResetError('');
    setResetSuccess('');
    setResetEmail((prev) => prev || email.trim());
    setResetOpen(true);
  };

  const handlePasswordResetSubmit = async (e) => {
    e.preventDefault();
    setResetError('');
    setResetSuccess('');
    setResetBusy(true);

    try {
      const result = await sendPasswordReset(resetEmail);
      setResetSuccess(
        `If an account is registered with ${result.email}, a password reset link has been sent. Please check your inbox and spam folder.`
      );
    } catch (err) {
      setResetError(err?.message || 'Unable to send password reset email.');
    } finally {
      setResetBusy(false);
    }
  };

  const handleEmailAuth = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setAuthError('Please enter both your email address and password.');
      return;
    }

    try {
      if (mode === 'signup') {
        await signUpWithEmail(email, password, fullName);
      } else {
        await signInWithEmail(email, password);
      }
      navigate('/app');
    } catch {
      // Error is handled in AuthContext state
    }
  };

  const handleGoogleAuth = async () => {
    try {
      await signInWithGoogle();
      navigate('/app');
    } catch {
      // Error is handled in AuthContext state
    }
  };

  return (
    <div className="min-h-screen bg-canvas text-ink flex flex-col">
      {/* Clean 3-zone top bar */}
      <header className="border-b border-border bg-surface/80 backdrop-blur-xs">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 h-16 flex items-center justify-between gap-8">
          <Link to="/" className="focus-visible:rounded-md">
            <BrandLogo size={28} />
          </Link>

          <nav
            aria-label="Landing sections"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-ink-muted"
          >
            <a
              href="#how-it-works"
              className="hover:text-ink transition-colors whitespace-nowrap shrink-0"
            >
              How it works
            </a>
            <a
              href="#mistake-model"
              className="hover:text-ink transition-colors whitespace-nowrap shrink-0"
            >
              Mistake taxonomy
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <ThemeToggle compact />
            <button
              type="button"
              onClick={user ? () => navigate(signedInDestination) : handleNavigateToSignIn}
              className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-lg bg-forest hover:bg-forest-hover text-on-forest text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {!user && <LogIn className="w-4 h-4 shrink-0" aria-hidden="true" />}
              <span>{user ? signedInLabel : 'Sign In'}</span>
              {user && <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 py-10 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            {/* Left Editorial Column */}
            <section className="lg:col-span-7 space-y-8">
              <div className="space-y-4">
                <p className="text-sm font-medium text-forest-ink">
                  Classes 10–12 · Academic Mistake Analysis
                </p>

                <h1
                  className="font-display text-3xl sm:text-4xl lg:text-[2.85rem] font-bold tracking-tight text-ink leading-[1.15]"
                  style={{ textWrap: 'balance' }}
                >
                  Spot the pattern. Correct the course.
                </h1>

                <p className="text-base sm:text-[17px] text-ink-muted leading-relaxed max-w-xl">
                  Marks rarely drop from one blind spot alone. ReTrace turns your mock tests and unit
                  papers into a structured mistake log—separating true concept gaps from avoidable
                  sign slips, misreads, and pacing losses.
                </p>
              </div>

              {/* Claim-to-proof preview block */}
              <div
                id="mistake-model"
                className="bg-sage border border-border-sage rounded-[14px] p-6 space-y-5"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border-sage pb-4">
                  <div>
                    <h2 className="font-display text-base font-semibold text-ink">
                      Sample Term Summary · Class 12 PCM
                    </h2>
                    <p className="text-xs text-ink-muted mt-0.5">
                      6 logged tests · 58 lost marks categorized
                    </p>
                  </div>
                  <p className="text-sm font-semibold text-forest-ink tabular-nums">
                    45 recoverable marks
                  </p>
                </div>

                <div className="space-y-3.5">
                  {PREVIEW_PATTERNS.map((item) => {
                    const meta = getCategoryMeta(item.category);
                    return (
                      <div key={item.category} className="space-y-1.5">
                        <div className="flex items-center justify-between gap-4 text-sm">
                          <MistakeCategoryLabel category={item.category} />
                          <span className="text-xs text-ink-muted tabular-nums whitespace-nowrap">
                            {item.marks} marks · {item.share}%
                          </span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-surface/80 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${meta.barClass}`}
                            style={{ width: `${item.share}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div
                id="how-it-works"
                className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-2 border-t border-border"
              >
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-forest-ink tabular-nums">01. Log</p>
                  <p className="text-sm font-semibold text-ink">Record every missed question</p>
                  <p className="text-xs text-ink-muted leading-relaxed">
                    Capture chapter, marks lost, and the exact reason the answer slipped.
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-forest-ink tabular-nums">02. Diagnose</p>
                  <p className="text-sm font-semibold text-ink">See recurring error patterns</p>
                  <p className="text-xs text-ink-muted leading-relaxed">
                    Separate conceptual gaps from calculation, sign, or timing errors.
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-forest-ink tabular-nums">03. Correct</p>
                  <p className="text-sm font-semibold text-ink">Target high-yield revisions</p>
                  <p className="text-xs text-ink-muted leading-relaxed">
                    Focus study hours on the chapters and habits costing the most marks.
                  </p>
                </div>
              </div>
            </section>

            {/* Right Login / Demo Entry Card */}
            <aside id="auth-panel" ref={authPanelRef} className="lg:col-span-5">
              <div className="bg-surface border border-border rounded-[14px] p-6 sm:p-8 shadow-xs space-y-6">
                {user ? (
                  <div className="space-y-5">
                    <div className="space-y-1.5">
                      <h2 className="font-display text-xl font-bold text-ink">
                        Welcome back
                      </h2>
                      <p className="text-sm text-ink-muted">
                        Signed in as{' '}
                        <span className="font-semibold text-ink">
                          {user.displayName || user.email}
                        </span>
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={!isProfileReady}
                      onClick={() => navigate(signedInDestination)}
                      className="w-full inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-lg bg-forest hover:bg-forest-hover text-on-forest text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
                    >
                      <span>{signedInLabel}</span>
                      <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      onClick={signOutUser}
                      className="w-full min-h-[40px] px-4 py-2 rounded-lg border border-border bg-surface-subtle hover:bg-sage text-sm font-medium text-ink transition-colors cursor-pointer"
                    >
                      Sign out
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="space-y-1.5">
                      <h2 className="font-display text-xl font-bold text-ink">
                        Student Workspace
                      </h2>
                      <p className="text-sm text-ink-muted">
                        Sign in with your ReTrace account, or explore the sample workspace immediately.
                      </p>
                    </div>

                    {/* Primary Demo Action */}
                    <div className="p-4 rounded-xl bg-sage border border-border-sage space-y-3">
                      <div className="space-y-0.5">
                        <p className="text-sm font-semibold text-ink">
                          Preview with sample Class 12 data
                        </p>
                        <p className="text-xs text-ink-muted">
                          Explore the dashboard, inspect 6 test analyses, or log a sample test.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleExploreDemo}
                        className="w-full inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-lg bg-forest hover:bg-forest-hover text-on-forest text-sm font-semibold transition-colors cursor-pointer"
                      >
                        <span>Explore Demo</span>
                        <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                      </button>
                    </div>

                    <div className="relative flex items-center py-0.5">
                      <div className="flex-1 border-t border-border" />
                      <span className="px-3 text-xs text-ink-subtle">or continue with account</span>
                      <div className="flex-1 border-t border-border" />
                    </div>

                    {/* Google Sign-In */}
                    <button
                      type="button"
                      disabled={authBusy}
                      onClick={handleGoogleAuth}
                      className="w-full inline-flex items-center justify-center gap-2.5 min-h-[42px] px-4 py-2 rounded-lg border border-border bg-surface hover:bg-surface-subtle text-ink text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
                    >
                      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                        <path
                          fill="#4285F4"
                          d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                        />
                        <path
                          fill="#34A853"
                          d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                        />
                        <path
                          fill="#EA4335"
                          d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                        />
                      </svg>
                      <span>Continue with Google</span>
                    </button>

                    {/* Sign in / Create account segmented switcher */}
                    <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-surface-subtle">
                      <button
                        type="button"
                        onClick={() => {
                          setMode('signin');
                          setResetOpen(false);
                          setResetError('');
                          setResetSuccess('');
                          setAuthError('');
                        }}
                        className={`py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                          mode === 'signin'
                            ? 'bg-surface text-ink shadow-xs'
                            : 'text-ink-muted hover:text-ink'
                        }`}
                      >
                        Sign in
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMode('signup');
                          setResetOpen(false);
                          setResetError('');
                          setResetSuccess('');
                          setAuthError('');
                        }}
                        className={`py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                          mode === 'signup'
                            ? 'bg-surface text-ink shadow-xs'
                            : 'text-ink-muted hover:text-ink'
                        }`}
                      >
                        Create account
                      </button>
                    </div>

                    {mode === 'signin' && resetOpen ? (
                      <form onSubmit={handlePasswordResetSubmit} noValidate className="space-y-3.5">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-sm font-semibold text-ink">
                            Reset password
                          </h3>
                          <button
                            type="button"
                            onClick={() => {
                              setResetOpen(false);
                              setResetError('');
                              setResetSuccess('');
                            }}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-forest-ink hover:underline cursor-pointer"
                          >
                            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Back to sign in</span>
                          </button>
                        </div>

                        <p className="text-xs text-ink-muted leading-relaxed">
                          Enter your email address and we will send a link to reset your password.
                        </p>

                        <div className="space-y-1.5">
                          <label
                            htmlFor="reset-email"
                            className="block text-sm font-medium text-ink"
                          >
                            Email address
                          </label>
                          <input
                            id="reset-email"
                            type="email"
                            value={resetEmail}
                            onChange={(e) => {
                              setResetEmail(e.target.value);
                              if (resetError) setResetError('');
                              if (resetSuccess) setResetSuccess('');
                            }}
                            placeholder="student@example.com"
                            autoComplete="email"
                            className="w-full min-h-[42px] px-3.5 py-2 rounded-lg border border-border bg-canvas text-sm text-ink placeholder:text-ink-subtle focus:border-forest focus:outline-none"
                          />
                        </div>

                        {resetError && (
                          <div
                            role="alert"
                            className="p-3 rounded-lg bg-coral-soft border border-coral/30 text-xs text-coral font-medium leading-relaxed"
                          >
                            {resetError}
                          </div>
                        )}

                        {resetSuccess && (
                          <div
                            role="status"
                            className="p-3 rounded-lg bg-sage border border-border-sage text-xs text-ink font-medium leading-relaxed flex items-start gap-2"
                          >
                            <CheckCircle2
                              className="w-4 h-4 text-forest-ink shrink-0 mt-0.5"
                              aria-hidden="true"
                            />
                            <span>{resetSuccess}</span>
                          </div>
                        )}

                        <button
                          type="submit"
                          disabled={resetBusy}
                          className="w-full inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 rounded-lg bg-forest hover:bg-forest-hover text-on-forest text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
                        >
                          <Mail className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>{resetBusy ? 'Sending link...' : 'Send reset link'}</span>
                        </button>
                      </form>
                    ) : (
                      <form onSubmit={handleEmailAuth} className="space-y-3.5">
                        {mode === 'signup' && (
                          <div className="space-y-1.5">
                            <label
                              htmlFor="signup-name"
                              className="block text-sm font-medium text-ink"
                            >
                              Full name
                            </label>
                            <input
                              id="signup-name"
                              type="text"
                              value={fullName}
                              onChange={(e) => setFullName(e.target.value)}
                              placeholder="Aarav Sharma"
                              autoComplete="name"
                              className="w-full min-h-[42px] px-3.5 py-2 rounded-lg border border-border bg-canvas text-sm text-ink placeholder:text-ink-subtle focus:border-forest focus:outline-none"
                            />
                          </div>
                        )}

                        <div className="space-y-1.5">
                          <label
                            htmlFor="login-email"
                            className="block text-sm font-medium text-ink"
                          >
                            Email address
                          </label>
                          <input
                            ref={emailInputRef}
                            id="login-email"
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="student@example.com"
                            autoComplete="email"
                            className="w-full min-h-[42px] px-3.5 py-2 rounded-lg border border-border bg-canvas text-sm text-ink placeholder:text-ink-subtle focus:border-forest focus:outline-none"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <label
                              htmlFor="login-password"
                              className="block text-sm font-medium text-ink"
                            >
                              Password
                            </label>
                            {mode === 'signin' && (
                              <button
                                type="button"
                                onClick={handleOpenReset}
                                className="text-xs font-semibold text-forest-ink hover:underline cursor-pointer"
                              >
                                Forgot password?
                              </button>
                            )}
                          </div>
                          <input
                            id="login-password"
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder={
                              mode === 'signup' ? 'At least 6 characters' : 'Enter your password'
                            }
                            autoComplete={
                              mode === 'signup' ? 'new-password' : 'current-password'
                            }
                            className="w-full min-h-[42px] px-3.5 py-2 rounded-lg border border-border bg-canvas text-sm text-ink placeholder:text-ink-subtle focus:border-forest focus:outline-none"
                          />
                        </div>

                        {authError && (
                          <div
                            role="alert"
                            className="p-3 rounded-lg bg-coral-soft border border-coral/30 text-xs text-coral font-medium leading-relaxed"
                          >
                            {authError}
                          </div>
                        )}

                        <button
                          type="submit"
                          disabled={authBusy}
                          className="w-full inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 rounded-lg border border-border bg-surface-subtle hover:bg-sage text-ink text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
                        >
                          {mode === 'signup' ? (
                            <UserPlus className="w-4 h-4 text-ink-muted shrink-0" aria-hidden="true" />
                          ) : (
                            <LogIn className="w-4 h-4 text-ink-muted shrink-0" aria-hidden="true" />
                          )}
                          <span>
                            {authBusy
                              ? 'Please wait...'
                              : mode === 'signup'
                                ? 'Create account'
                                : 'Sign in with Email'}
                          </span>
                        </button>
                      </form>
                    )}
                  </>
                )}
              </div>
            </aside>
          </div>
        </div>
      </main>

      <footer className="border-t border-border py-5">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-ink-subtle">
          <p>ReTrace · Academic Performance & Mistake Analysis (Classes 10–12)</p>
          <p>Spot the pattern. Correct the course.</p>
        </div>
      </footer>
    </div>
  );
}
