import {
  Activity,
  CheckCircle2,
  Database,
  LogOut,
  Moon,
  Pencil,
  ShieldAlert,
  Sun,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import MistakeCategoryLabel from '../components/MistakeCategoryIndicator';
import SubjectSelector from '../components/SubjectSelector';
import { useAuth } from '../context/AuthContext';
import { useProfile } from '../context/ProfileContext';
import { useTheme } from '../context/ThemeContext';
import { MISTAKE_CATEGORIES } from '../data/sampleTests';
import {
  CLASS_LEVELS,
  getAcademicSessionOptions,
  getCurrentAcademicSession,
  getDefaultSubjectsForSetup,
} from '../data/subjectCatalogue';
import {
  GEMINI_BACKEND_NAME,
  GEMINI_MODEL_NAME,
  runGeminiConnectionTest,
} from '../lib/ai';
import { getFirebasePublicMeta } from '../lib/firebase';
import { runFirestoreReadWriteVerification } from '../lib/firebaseVerification';

const CATEGORY_DESCRIPTIONS = {
  'Formula / Sign Slip':
    'Known concept, but a sign convention, unit conversion, or formula constant slipped during substitution.',
  'Conceptual Gap':
    'Underlying rule, derivation, or condition was misunderstood and needs targeted revision.',
  'Calculation Error':
    'Arithmetic, algebraic expansion, or logarithm slip during multi-step solving.',
  'Misread Question':
    'Missed a constraint, asked quantity, or negative phrasing in the prompt.',
  'Time Pressure':
    'Ran short on time near the end of the paper, leaving steps incomplete or rushed.',
};

export default function ProfilePage() {
  const navigate = useNavigate();
  const { user, signOutUser } = useAuth();
  const { activeProfile, savingProfile, updateAcademicProfile } = useProfile();
  const { theme, setTheme } = useTheme();
  const firebaseMeta = getFirebasePublicMeta();

  const [editingAcademic, setEditingAcademic] = useState(false);
  const [editName, setEditName] = useState(activeProfile?.displayName || '');
  const [editClass, setEditClass] = useState(activeProfile?.classLevel || 12);
  const [editStream, setEditStream] = useState(activeProfile?.stream || 'Science');
  const [editSession, setEditSession] = useState(
    activeProfile?.academicSession || getCurrentAcademicSession()
  );
  const [editSubjects, setEditSubjects] = useState(activeProfile?.subjects || []);
  const [editError, setEditError] = useState('');
  const [editSuccess, setEditSuccess] = useState('');

  const [verifying, setVerifying] = useState(false);
  const [verificationResult, setVerificationResult] = useState(null);
  const [testingGemini, setTestingGemini] = useState(false);
  const [geminiResult, setGeminiResult] = useState(null);

  const sessionOptions = getAcademicSessionOptions();

  const startEditingAcademic = () => {
    setEditName(activeProfile?.displayName || '');
    setEditClass(activeProfile?.classLevel || 12);
    setEditStream(activeProfile?.stream || 'Science');
    setEditSession(activeProfile?.academicSession || getCurrentAcademicSession());
    setEditSubjects(activeProfile?.subjects || []);
    setEditError('');
    setEditSuccess('');
    setEditingAcademic(true);
  };

  const handleEditClassChange = (nextClass) => {
    setEditClass(nextClass);
    if (nextClass === 10) {
      setEditSubjects(getDefaultSubjectsForSetup(10, null));
    } else {
      const nextStream = editStream || 'Science';
      setEditStream(nextStream);
      if (activeProfile?.classLevel === 10) {
        setEditSubjects(getDefaultSubjectsForSetup(nextClass, nextStream));
      }
    }
  };

  const handleEditStreamChange = (nextStream) => {
    setEditStream(nextStream);
    setEditSubjects(getDefaultSubjectsForSetup(editClass, nextStream));
  };

  const handleSaveAcademic = async (e) => {
    e.preventDefault();
    setEditError('');
    setEditSuccess('');

    if (!editName.trim()) {
      setEditError('Student name cannot be empty.');
      return;
    }
    if (!editSubjects.length) {
      setEditError('Please keep at least one subject selected.');
      return;
    }

    try {
      await updateAcademicProfile({
        displayName: editName.trim(),
        board: activeProfile?.board || 'CBSE',
        classLevel: Number(editClass),
        stream: Number(editClass) === 10 ? null : editStream,
        academicSession: editSession.trim(),
        subjects: editSubjects,
      });
      setEditingAcademic(false);
      setEditSuccess(
        user
          ? 'Academic profile updated in Firestore.'
          : 'Demo profile updated for this session.'
      );
    } catch (err) {
      setEditError(err?.message || 'Unable to save profile updates.');
    }
  };

  const handleSignOut = async () => {
    await signOutUser();
    navigate('/');
  };

  const handleVerifyFirestore = async () => {
    setVerifying(true);
    const result = await runFirestoreReadWriteVerification(user);
    setVerificationResult(result);
    setVerifying(false);
  };

  const handleTestGeminiConnection = async () => {
    setTestingGemini(true);
    setGeminiResult(null);
    const result = await runGeminiConnectionTest();
    setGeminiResult(result);
    setTestingGemini(false);
  };

  const displayName = activeProfile?.displayName || user?.displayName || user?.email || 'Student';
  const streamText = activeProfile?.stream ? ` · ${activeProfile.stream}` : '';
  const accountSubtitle = `${activeProfile?.board || 'CBSE'} · Class ${
    activeProfile?.classLevel || 12
  }${streamText} · ${activeProfile?.academicSession || ''}${user ? '' : ' (Demo Mode)'}`;

  return (
    <div className="space-y-8 max-w-4xl">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border pb-6">
        <div className="space-y-1">
          <p className="text-xs font-medium text-ink-muted">Student Profile</p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink">
            {displayName}
          </h1>
          <p className="text-sm text-ink-muted">{accountSubtitle}</p>
        </div>

        <button
          type="button"
          onClick={handleSignOut}
          className="inline-flex items-center justify-center gap-2 min-h-[40px] px-4 py-2 rounded-lg border border-border bg-surface hover:bg-surface-subtle text-sm font-semibold text-ink transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <LogOut className="w-4 h-4 text-ink-muted" aria-hidden="true" />
          <span>{user ? 'Sign out' : 'Exit Demo View'}</span>
        </button>
      </header>

      {editSuccess && (
        <div
          role="status"
          className="p-4 rounded-xl bg-sage border border-border-sage text-sm text-ink flex items-center gap-2.5"
        >
          <CheckCircle2 className="w-4 h-4 text-forest-ink shrink-0" aria-hidden="true" />
          <span>{editSuccess}</span>
        </div>
      )}

      {/* Academic Information View / Editor */}
      <section className="bg-surface border border-border rounded-[12px] p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold text-ink">
              Academic Profile & Subjects
            </h2>
            <p className="text-xs text-ink-muted">
              Controls available subjects, syllabus chapters, and analytics across ReTrace.
            </p>
          </div>

          {editingAcademic ? (
            <button
              type="button"
              onClick={() => {
                setEditingAcademic(false);
                setEditError('');
              }}
              className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-lg border border-border bg-surface-subtle text-xs font-semibold text-ink cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Cancel</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={startEditingAcademic}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-lg border border-border bg-surface-subtle hover:bg-sage text-xs font-semibold text-ink transition-colors cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Edit Academic Profile</span>
            </button>
          )}
        </div>

        {editingAcademic ? (
          <form onSubmit={handleSaveAcademic} className="space-y-5 pt-2 border-t border-border">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="edit-name" className="block text-sm font-medium text-ink">
                  Student name
                </label>
                <input
                  id="edit-name"
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full min-h-[40px] px-3.5 py-2 rounded-lg border border-border bg-canvas text-sm text-ink focus:border-forest focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="edit-session" className="block text-sm font-medium text-ink">
                  Academic session
                </label>
                <select
                  id="edit-session"
                  value={
                    sessionOptions.includes(editSession)
                      ? editSession
                      : sessionOptions[1]
                  }
                  onChange={(e) => setEditSession(e.target.value)}
                  className="w-full min-h-[40px] px-3.5 py-2 rounded-lg border border-border bg-canvas text-sm text-ink tabular-nums focus:border-forest focus:outline-none"
                >
                  {sessionOptions.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium text-ink">Class</p>
              <div className="grid grid-cols-3 gap-3">
                {CLASS_LEVELS.map((lvl) => {
                  const active = Number(editClass) === lvl;
                  return (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => handleEditClassChange(lvl)}
                      className={`min-h-[40px] px-3 py-2 rounded-lg border text-sm font-semibold transition-colors cursor-pointer ${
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

            <SubjectSelector
              classLevel={editClass}
              stream={editStream}
              onStreamChange={handleEditStreamChange}
              subjects={editSubjects}
              onSubjectsChange={setEditSubjects}
            />

            {editError && (
              <p
                role="alert"
                className="p-3 rounded-lg bg-coral-soft border border-coral/30 text-xs text-coral font-medium"
              >
                {editError}
              </p>
            )}

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="submit"
                disabled={savingProfile}
                className="min-h-[42px] px-5 py-2 rounded-lg bg-forest hover:bg-forest-hover text-on-forest text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
              >
                {savingProfile ? 'Saving changes...' : 'Save Academic Profile'}
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-4">
            <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-1 border-t border-border">
              <div className="pt-3 space-y-0.5">
                <dt className="text-xs text-ink-muted">Board</dt>
                <dd className="text-sm font-semibold text-ink">
                  {activeProfile?.board || 'CBSE'}
                </dd>
              </div>
              <div className="pt-3 space-y-0.5">
                <dt className="text-xs text-ink-muted">Class</dt>
                <dd className="text-sm font-semibold text-ink tabular-nums">
                  Class {activeProfile?.classLevel || 12}
                </dd>
              </div>
              <div className="pt-3 space-y-0.5">
                <dt className="text-xs text-ink-muted">Stream</dt>
                <dd className="text-sm font-semibold text-ink">
                  {activeProfile?.classLevel === 10
                    ? 'Secondary (General)'
                    : activeProfile?.stream || 'Science'}
                </dd>
              </div>
              <div className="pt-3 space-y-0.5">
                <dt className="text-xs text-ink-muted">Session</dt>
                <dd className="text-sm font-semibold text-ink tabular-nums">
                  {activeProfile?.academicSession || getCurrentAcademicSession()}
                </dd>
              </div>
            </dl>

            <div className="pt-3 border-t border-border space-y-1.5">
              <p className="text-xs font-medium text-ink-muted">
                Active Subjects ({activeProfile?.subjects?.length || 0})
              </p>
              <p className="text-sm font-medium text-ink leading-relaxed">
                {activeProfile?.subjects?.join(' · ') || 'No subjects selected'}
              </p>
            </div>
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Account & Firebase Project Context */}
        <section className="bg-surface border border-border rounded-[12px] p-6 space-y-4">
          <h2 className="font-display text-base font-semibold text-ink">
            Account & Connection
          </h2>
          <dl className="space-y-3 text-sm">
            <div className="flex items-center justify-between gap-4 py-1 border-b border-border">
              <dt className="text-ink-muted">Mode</dt>
              <dd className="font-medium text-ink">
                {user ? 'Signed in' : 'Demo preview (isolated)'}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-1 border-b border-border">
              <dt className="text-ink-muted">Email</dt>
              <dd className="font-medium text-ink truncate">
                {user?.email || activeProfile?.email || 'Demo session'}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-1 border-b border-border">
              <dt className="text-ink-muted">Firebase Project</dt>
              <dd className="font-medium text-forest-ink tabular-nums">
                {firebaseMeta.projectId}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-1">
              <dt className="text-ink-muted">App Check</dt>
              <dd className="font-medium text-ink">
                {firebaseMeta.appCheckConfigured
                  ? 'reCAPTCHA Enterprise active'
                  : 'Site key not set in .env'}
              </dd>
            </div>
          </dl>
        </section>

        {/* Theme Preference */}
        <section className="bg-sage border border-border-sage rounded-[12px] p-6 space-y-4">
          <div className="space-y-1">
            <h2 className="font-display text-base font-semibold text-ink">
              Appearance
            </h2>
            <p className="text-xs text-ink-muted">
              Choose how ReTrace looks on this device. Your preference is saved locally.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <button
              type="button"
              onClick={() => setTheme('light')}
              className={`flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-lg border text-sm font-semibold transition-colors cursor-pointer ${
                theme === 'light'
                  ? 'bg-forest text-on-forest border-forest'
                  : 'bg-surface text-ink border-border hover:bg-surface-subtle'
              }`}
            >
              <Sun className="w-4 h-4" aria-hidden="true" />
              <span>Light</span>
            </button>

            <button
              type="button"
              onClick={() => setTheme('dark')}
              className={`flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-lg border text-sm font-semibold transition-colors cursor-pointer ${
                theme === 'dark'
                  ? 'bg-forest text-on-forest border-forest'
                  : 'bg-surface text-ink border-border hover:bg-surface-subtle'
              }`}
            >
              <Moon className="w-4 h-4" aria-hidden="true" />
              <span>Dark</span>
            </button>
          </div>
        </section>
      </div>

      {/* Firestore Verification Panel */}
      <section className="bg-surface border border-border rounded-[12px] p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-base font-semibold text-ink">
              Firestore Connection Verification
            </h2>
            <p className="text-xs text-ink-muted">
              Writes and reads a sample check document under your authenticated user path in{' '}
              <span className="font-medium text-ink">{firebaseMeta.projectId}</span>.
            </p>
          </div>

          <button
            type="button"
            disabled={verifying}
            onClick={handleVerifyFirestore}
            className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 rounded-lg bg-forest hover:bg-forest-hover text-on-forest text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60"
          >
            <Database className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{verifying ? 'Testing Firestore...' : 'Test Firestore Read / Write'}</span>
          </button>
        </div>

        {verificationResult && (
          <div
            role="status"
            className={`p-4 rounded-xl border text-sm flex items-start gap-3 ${
              verificationResult.ok
                ? 'bg-sage border-border-sage text-ink'
                : 'bg-coral-soft border-coral/30 text-coral'
            }`}
          >
            {verificationResult.ok ? (
              <CheckCircle2 className="w-5 h-5 text-forest-ink shrink-0 mt-0.5" aria-hidden="true" />
            ) : (
              <ShieldAlert className="w-5 h-5 text-coral shrink-0 mt-0.5" aria-hidden="true" />
            )}
            <div className="space-y-1">
              <p className="font-semibold">{verificationResult.message}</p>
              {verificationResult.docPath && (
                <p className="text-xs text-ink-muted">
                  Path: {verificationResult.docPath} · Nonce: {verificationResult.nonce}
                </p>
              )}
              {verificationResult.code && (
                <p className="text-xs">Firebase error code: {verificationResult.code}</p>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Developer-only Gemini AI Logic Diagnostic (hidden in production builds) */}
      {import.meta.env.DEV && (
        <section className="bg-surface border border-border rounded-[12px] p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-baseline gap-2.5">
                <h2 className="font-display text-base font-semibold text-ink">
                  Firebase AI Logic Diagnostic
                </h2>
                <span className="text-xs font-medium text-ink-subtle">
                  Development only
                </span>
              </div>
              <p className="text-xs text-ink-muted">
                Sends one structured JSON health check (no student data) to{' '}
                <span className="font-medium text-ink">{GEMINI_MODEL_NAME}</span> via{' '}
                {GEMINI_BACKEND_NAME} using reCAPTCHA Enterprise App Check.
              </p>
            </div>

            <button
              type="button"
              disabled={testingGemini}
              onClick={handleTestGeminiConnection}
              className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 rounded-lg border border-border bg-surface-subtle hover:bg-sage text-sm font-semibold text-ink transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              <Activity className="w-4 h-4 text-forest-ink shrink-0" aria-hidden="true" />
              <span>{testingGemini ? 'Testing Gemini...' : 'Test Gemini Connection'}</span>
            </button>
          </div>

          {geminiResult && (
            <div
              role="status"
              className={`p-4 rounded-xl border text-sm flex items-start gap-3 ${
                geminiResult.ok
                  ? 'bg-sage border-border-sage text-ink'
                  : 'bg-coral-soft border-coral/30 text-coral'
              }`}
            >
              {geminiResult.ok ? (
                <CheckCircle2 className="w-5 h-5 text-forest-ink shrink-0 mt-0.5" aria-hidden="true" />
              ) : (
                <ShieldAlert className="w-5 h-5 text-coral shrink-0 mt-0.5" aria-hidden="true" />
              )}
              <div className="space-y-1.5 min-w-0 flex-1">
                <p className="font-semibold">
                  {geminiResult.ok
                    ? geminiResult.data?.message || 'Gemini connection succeeded.'
                    : geminiResult.message}
                </p>
                <p className="text-xs text-ink-muted">
                  Model: {geminiResult.model} · Project: {geminiResult.projectId} · SDK:{' '}
                  {geminiResult.sdkVersion} · App Check:{' '}
                  {geminiResult.appCheckActive ? 'reCAPTCHA Enterprise' : 'Missing'} · Debug
                  token: {geminiResult.debugTokenUsed ? 'Yes' : 'Disabled'}
                </p>
                {geminiResult.ok ? (
                  <pre className="p-2.5 rounded-lg bg-canvas border border-border text-xs text-ink overflow-x-auto">
                    {JSON.stringify(geminiResult.data, null, 2)}
                  </pre>
                ) : (
                  <div className="text-xs space-y-0.5">
                    <p>
                      Category: {geminiResult.category} · Code: {geminiResult.code}
                    </p>
                    {geminiResult.technicalDetails && (
                      <p className="break-words opacity-90">
                        Details: {geminiResult.technicalDetails}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Mistake Taxonomy Reference */}
      <section className="bg-surface border border-border rounded-[12px] p-6 space-y-4">
        <div className="space-y-1">
          <h2 className="font-display text-base font-semibold text-ink">
            Mistake Taxonomy
          </h2>
          <p className="text-xs text-ink-muted">
            ReTrace classifies missed questions into five practical categories to separate knowledge gaps from execution slips.
          </p>
        </div>

        <div className="divide-y divide-border">
          {MISTAKE_CATEGORIES.map((category) => (
            <div
              key={category}
              className="py-3.5 first:pt-1 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
            >
              <div className="sm:w-52 shrink-0">
                <MistakeCategoryLabel category={category} />
              </div>
              <p className="text-xs sm:text-sm text-ink-muted flex-1">
                {CATEGORY_DESCRIPTIONS[category]}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
