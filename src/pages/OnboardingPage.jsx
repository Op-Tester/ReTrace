import { ArrowLeft, ArrowRight, CheckCircle2, LogOut, RefreshCw, ShieldAlert } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import BrandLogo from '../components/BrandLogo';
import SubjectSelector from '../components/SubjectSelector';
import ThemeToggle from '../components/ThemeToggle';
import { useAuth } from '../context/AuthContext';
import { useProfile } from '../context/ProfileContext';
import {
  BOARD_OPTIONS,
  CLASS_LEVELS,
  getAcademicSessionOptions,
  getCurrentAcademicSession,
  getDefaultSubjectsForSetup,
} from '../data/subjectCatalogue';

export default function OnboardingPage() {
  const navigate = useNavigate();
  const { user, signOutUser, enterDemoMode } = useAuth();
  const {
    profile,
    profileError,
    profileErrorCode,
    savingProfile,
    saveOnboardingProfile,
    retryProfileLoad,
  } = useProfile();

  const [step, setStep] = useState(1);
  const [displayName, setDisplayName] = useState(
    profile?.displayName || user?.displayName || ''
  );
  const [board, setBoard] = useState(profile?.board || 'CBSE');
  const [classLevel, setClassLevel] = useState(profile?.classLevel || 12);
  const [stream, setStream] = useState(profile?.stream || 'Science');
  const [academicSession, setAcademicSession] = useState(
    profile?.academicSession || getCurrentAcademicSession()
  );
  const [subjects, setSubjects] = useState(() =>
    profile?.subjects?.length
      ? profile.subjects
      : getDefaultSubjectsForSetup(profile?.classLevel || 12, profile?.stream || 'Science')
  );
  const [customSubjects, setCustomSubjects] = useState(
    () => profile?.customSubjects || []
  );
  const [stepError, setStepError] = useState('');

  const sessionOptions = getAcademicSessionOptions();
  const [customSessionMode, setCustomSessionMode] = useState(
    !sessionOptions.includes(academicSession)
  );

  useEffect(() => {
    if (!displayName && user?.displayName) {
      setDisplayName(user.displayName);
    }
  }, [user?.displayName, displayName]);

  const handleClassChange = (nextClass) => {
    setClassLevel(nextClass);
    setStepError('');
    if (nextClass === 10) {
      setSubjects(getDefaultSubjectsForSetup(10, null));
    } else {
      const nextStream = stream || 'Science';
      setStream(nextStream);
      setSubjects(getDefaultSubjectsForSetup(nextClass, nextStream));
    }
  };

  const handleStreamChange = (nextStream) => {
    setStream(nextStream);
    setStepError('');
    setSubjects(getDefaultSubjectsForSetup(classLevel, nextStream));
  };

  const handleNextStep = (e) => {
    e.preventDefault();
    setStepError('');

    if (!displayName.trim()) {
      setStepError('Please enter your full name to continue.');
      return;
    }
    if (![10, 11, 12].includes(Number(classLevel))) {
      setStepError('Please select Class 10, 11, or 12.');
      return;
    }
    if (!academicSession.trim()) {
      setStepError('Please specify your academic session (e.g., 2026-27).');
      return;
    }

    setStep(2);
  };

  const handleCompleteOnboarding = async (e) => {
    e.preventDefault();
    setStepError('');

    if (!subjects.length) {
      setStepError('Please select at least one subject to personalize your workspace.');
      return;
    }

    try {
      await saveOnboardingProfile({
        displayName,
        board,
        classLevel,
        stream: Number(classLevel) === 10 ? null : stream,
        subjects,
        customSubjects,
        academicSession,
      });
      navigate('/app', { replace: true });
    } catch (err) {
      setStepError(err?.message || 'Could not save your profile. Please try again.');
    }
  };

  const handleSignOut = async () => {
    await signOutUser();
    navigate('/', { replace: true });
  };

  const handleFallbackDemo = async () => {
    await signOutUser();
    enterDemoMode();
    navigate('/app', { replace: true });
  };

  return (
    <div className="min-h-screen bg-canvas text-ink flex flex-col">
      {/* Minimal Header */}
      <header className="border-b border-border bg-surface">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <BrandLogo size={28} />
          <div className="flex items-center gap-2.5">
            <ThemeToggle compact />
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-2 rounded-lg border border-border bg-surface hover:bg-surface-subtle text-xs font-semibold text-ink-muted hover:text-ink transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 py-8 sm:py-12 px-4 sm:px-6">
        <div className="max-w-2xl mx-auto space-y-6">
          {/* Progress Header */}
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs font-medium text-ink-muted">
              <span>Step {step} of 2</span>
              <span>
                {step === 1 ? 'Basic Information' : 'Subject Selection'}
              </span>
            </div>

            <div
              className="grid grid-cols-2 gap-2"
              role="progressbar"
              aria-valuenow={step}
              aria-valuemin={1}
              aria-valuemax={2}
              aria-label="Onboarding progress"
            >
              <div className="h-1.5 rounded-full bg-forest" />
              <div
                className={`h-1.5 rounded-full transition-colors ${
                  step === 2 ? 'bg-forest' : 'bg-border'
                }`}
              />
            </div>
          </div>

          {/* Firestore Rule Pending Notice (if getDoc failed with permission-denied) */}
          {profileError && (
            <div
              role="alert"
              className="p-4 rounded-xl bg-coral-soft border border-coral/30 space-y-3"
            >
              <div className="flex items-start gap-3">
                <ShieldAlert className="w-5 h-5 text-coral shrink-0 mt-0.5" aria-hidden="true" />
                <div className="space-y-1 text-sm">
                  <p className="font-semibold text-coral">
                    Unable to access your profile document ({profileErrorCode || 'error'})
                  </p>
                  <p className="text-xs text-ink-muted leading-relaxed">
                    {profileError}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 pl-8">
                <button
                  type="button"
                  onClick={retryProfileLoad}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface border border-border text-xs font-semibold text-ink hover:bg-surface-subtle cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Retry profile check</span>
                </button>
                <button
                  type="button"
                  onClick={handleFallbackDemo}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold text-forest-ink hover:underline cursor-pointer"
                >
                  Explore Demo mode instead
                </button>
              </div>
            </div>
          )}

          {/* Onboarding Card */}
          <div className="bg-surface border border-border rounded-[14px] p-6 sm:p-8 shadow-xs space-y-6">
            {step === 1 ? (
              <form onSubmit={handleNextStep} className="space-y-6">
                <div className="space-y-1.5">
                  <h1 className="font-display text-2xl font-bold tracking-tight text-ink">
                    Set up your academic profile
                  </h1>
                  <p className="text-sm text-ink-muted">
                    ReTrace uses your class and board to tailor test logging, chapters, and mistake analytics.
                  </p>
                </div>

                <div className="space-y-4">
                  {/* Student Name */}
                  <div className="space-y-1.5">
                    <label htmlFor="onboard-name" className="block text-sm font-medium text-ink">
                      Student name
                    </label>
                    <input
                      id="onboard-name"
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Enter your full name"
                      autoComplete="name"
                      className="w-full min-h-[42px] px-3.5 py-2 rounded-lg border border-border bg-canvas text-sm text-ink placeholder:text-ink-subtle focus:border-forest focus:outline-none"
                    />
                  </div>

                  {/* Board */}
                  <div className="space-y-1.5">
                    <label htmlFor="onboard-board" className="block text-sm font-medium text-ink">
                      Education board
                    </label>
                    <select
                      id="onboard-board"
                      value={board}
                      onChange={(e) => setBoard(e.target.value)}
                      className="w-full min-h-[42px] px-3.5 py-2 rounded-lg border border-border bg-canvas text-sm text-ink focus:border-forest focus:outline-none"
                    >
                      {BOARD_OPTIONS.map((b) => (
                        <option key={b} value={b}>
                          {b}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Class 10 / 11 / 12 */}
                  <div className="space-y-2">
                    <p className="text-sm font-medium text-ink">Class</p>
                    <div className="grid grid-cols-3 gap-3">
                      {CLASS_LEVELS.map((lvl) => {
                        const active = Number(classLevel) === lvl;
                        return (
                          <button
                            key={lvl}
                            type="button"
                            onClick={() => handleClassChange(lvl)}
                            aria-pressed={active}
                            className={`min-h-[46px] px-4 py-2.5 rounded-xl border text-sm font-semibold transition-colors cursor-pointer ${
                              active
                                ? 'bg-forest text-on-forest border-forest'
                                : 'bg-canvas text-ink border-border hover:bg-surface-subtle'
                            }`}
                          >
                            Class {lvl}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Academic Session */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <label htmlFor="onboard-session" className="block text-sm font-medium text-ink">
                        Academic session
                      </label>
                      <button
                        type="button"
                        onClick={() => setCustomSessionMode((prev) => !prev)}
                        className="text-xs font-semibold text-forest-ink hover:underline cursor-pointer"
                      >
                        {customSessionMode ? 'Choose standard session' : 'Enter custom session'}
                      </button>
                    </div>

                    {customSessionMode ? (
                      <input
                        id="onboard-session"
                        type="text"
                        value={academicSession}
                        onChange={(e) => setAcademicSession(e.target.value)}
                        placeholder="e.g., 2026-27"
                        className="w-full min-h-[42px] px-3.5 py-2 rounded-lg border border-border bg-canvas text-sm text-ink tabular-nums focus:border-forest focus:outline-none"
                      />
                    ) : (
                      <select
                        id="onboard-session"
                        value={academicSession}
                        onChange={(e) => setAcademicSession(e.target.value)}
                        className="w-full min-h-[42px] px-3.5 py-2 rounded-lg border border-border bg-canvas text-sm text-ink tabular-nums focus:border-forest focus:outline-none"
                      >
                        {sessionOptions.map((session) => (
                          <option key={session} value={session}>
                            {session}
                            {session === getCurrentAcademicSession() ? ' (Current)' : ''}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                </div>

                {stepError && (
                  <p
                    role="alert"
                    className="p-3 rounded-lg bg-coral-soft border border-coral/30 text-xs text-coral font-medium"
                  >
                    {stepError}
                  </p>
                )}

                <div className="pt-2 flex justify-end">
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-lg bg-forest hover:bg-forest-hover text-on-forest text-sm font-semibold transition-colors cursor-pointer"
                  >
                    <span>Continue to Subjects</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleCompleteOnboarding} className="space-y-6">
                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-forest-ink">
                    {board} · Class {classLevel} · Session {academicSession}
                  </p>
                  <h1 className="font-display text-2xl font-bold tracking-tight text-ink">
                    Choose your subjects
                  </h1>
                  <p className="text-sm text-ink-muted">
                    {Number(classLevel) === 10
                      ? 'Select your Class 10 Mathematics tier, core subjects, languages, and any optional subject.'
                      : 'Pick your stream, languages, and any cross-stream or additional subjects you are taking.'}
                  </p>
                </div>

                <SubjectSelector
                  classLevel={classLevel}
                  stream={stream}
                  onStreamChange={handleStreamChange}
                  subjects={subjects}
                  onSubjectsChange={(next) => {
                    setStepError('');
                    setSubjects(next);
                  }}
                  customSubjects={customSubjects}
                  onCustomSubjectsChange={(nextCustom) => {
                    setStepError('');
                    setCustomSubjects(nextCustom);
                  }}
                />

                {stepError && (
                  <p
                    role="alert"
                    className="p-3 rounded-lg bg-coral-soft border border-coral/30 text-xs text-coral font-medium"
                  >
                    {stepError}
                  </p>
                )}

                <div className="pt-2 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
                  <button
                    type="button"
                    disabled={savingProfile}
                    onClick={() => {
                      setStepError('');
                      setStep(1);
                    }}
                    className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-lg border border-border bg-surface hover:bg-surface-subtle text-sm font-semibold text-ink transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                    <span>Back</span>
                  </button>

                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-lg bg-forest hover:bg-forest-hover text-on-forest text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    <span>{savingProfile ? 'Saving profile...' : 'Finish & Open Dashboard'}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
