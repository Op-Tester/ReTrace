import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  BookOpen,
  Check,
  History,
  Play,
  Plus,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import MistakeCategoryLabel, { getCategoryMeta } from '../components/MistakeCategoryIndicator';
import { useAuth } from '../context/AuthContext';
import { usePractice } from '../context/PracticeContext';
import { useProfile } from '../context/ProfileContext';
import { useTests } from '../context/TestsContext';
import {
  getProfileScopedTests,
  getSmartPracticeFocus,
} from '../data/sampleTests';
import { getChaptersForSubject } from '../data/subjectCatalogue';
import { generateValidatedPracticeSet } from '../lib/smartPracticeAi';
import {
  collapseWhitespace,
  deduplicateChapters,
  normalizeChapterLabel,
} from '../utils/chapterUtils';
import {
  computePracticeAnalytics,
  formatPracticeDate,
  getAllowedFormatsForSubject,
  MAX_PRACTICE_QUESTION_COUNT,
  MIN_PRACTICE_QUESTION_COUNT,
  validatePracticeQuestionCount,
} from '../utils/practiceAnalytics';

const QUESTION_COUNT_PRESETS = [3, 5, 10];

function buildRecommendationReason(chapterEntry) {
  const parts = [];
  if (chapterEntry.isRecurring) {
    parts.push(`Recurring across ${chapterEntry.distinctTestsWithMistakes} tests`);
  } else {
    parts.push(`Appeared in ${chapterEntry.distinctTestsWithMistakes} test`);
  }
  parts.push(
    `${chapterEntry.mistakeCount} ${
      chapterEntry.mistakeCount === 1 ? 'mistake' : 'mistakes'
    }`
  );
  parts.push(`−${chapterEntry.marksLost} marks lost`);
  if (chapterEntry.dominantCategory) {
    parts.push(`Primary cause: ${chapterEntry.dominantCategory}`);
  }
  return parts.join(' · ');
}

export default function SmartPracticePage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const { activeProfile } = useProfile();
  const { tests, loadingTests } = useTests();
  const {
    sessions,
    loadingSessions,
    practiceFirestoreError,
    createPracticeSession,
  } = usePractice();

  const initialTab = searchParams.get('tab') === 'history' ? 'history' : 'setup';
  const [activeTab, setActiveTab] = useState(initialTab);

  const profileTests = useMemo(
    () => getProfileScopedTests(tests, activeProfile),
    [tests, activeProfile]
  );

  const focus = useMemo(
    () => getSmartPracticeFocus(profileTests, activeProfile, { isDemo: !user }),
    [profileTests, activeProfile, user]
  );

  const practiceAnalytics = useMemo(
    () => computePracticeAnalytics(sessions),
    [sessions]
  );

  const inProgressSessions = useMemo(
    () => sessions.filter((s) => s.status !== 'completed'),
    [sessions]
  );

  const availableSubjects = useMemo(() => {
    const set = new Map();
    for (const s of activeProfile?.subjects || []) {
      const clean = collapseWhitespace(s);
      if (clean) set.set(clean.toLowerCase(), clean);
    }
    for (const s of focus.subjectPerformance || []) {
      const clean = collapseWhitespace(s.subject);
      if (clean && !set.has(clean.toLowerCase())) {
        set.set(clean.toLowerCase(), clean);
      }
    }
    return Array.from(set.values());
  }, [activeProfile?.subjects, focus.subjectPerformance]);

  const [selectedSubject, setSelectedSubject] = useState('');
  const [selectedChapters, setSelectedChapters] = useState([]);
  const [customChapterInput, setCustomChapterInput] = useState('');
  const [chapterNotice, setChapterNotice] = useState('');
  const [questionCountMode, setQuestionCountMode] = useState('5'); // '3' | '5' | '10' | 'custom'
  const [customQuestionCountInput, setCustomQuestionCountInput] = useState('8');
  const [selectedFormats, setSelectedFormats] = useState([]); // empty = Mixed CBSE Pattern
  const [generating, setGenerating] = useState(false);
  const [generationStage, setGenerationStage] = useState('');
  const [generationError, setGenerationError] = useState('');

  const questionCountValidation = useMemo(() => {
    if (questionCountMode !== 'custom') {
      return validatePracticeQuestionCount(Number(questionCountMode));
    }
    return validatePracticeQuestionCount(customQuestionCountInput);
  }, [questionCountMode, customQuestionCountInput]);

  const resolvedQuestionCount = questionCountValidation.valid
    ? questionCountValidation.value
    : null;

  const generationLockRef = useRef(false);
  const queryAppliedRef = useRef(false);

  // Sync URL ?tab=history
  useEffect(() => {
    const paramTab = searchParams.get('tab');
    if (paramTab === 'history') {
      setActiveTab('history');
    }
  }, [searchParams]);

  // Pre-fill from query params (?subject=...&chapter=...) or top recommended subject once
  useEffect(() => {
    if (queryAppliedRef.current) return;
    const paramSubject = searchParams.get('subject');
    const paramChapter = searchParams.get('chapter');

    if (paramSubject && availableSubjects.length > 0) {
      const matchedSubj =
        availableSubjects.find(
          (s) => s.toLowerCase() === collapseWhitespace(paramSubject).toLowerCase()
        ) || paramSubject;
      setSelectedSubject(matchedSubj);
      if (paramChapter) {
        const catalogue = getChaptersForSubject(matchedSubj, activeProfile?.classLevel);
        setSelectedChapters([
          normalizeChapterLabel(paramChapter, catalogue),
        ]);
      }
      queryAppliedRef.current = true;
      return;
    }

    if (!selectedSubject && availableSubjects.length > 0) {
      const topRecSubject = focus.weakChapters?.[0]?.subject;
      const initialSubj =
        (topRecSubject &&
          availableSubjects.find(
            (s) => s.toLowerCase() === topRecSubject.toLowerCase()
          )) ||
        availableSubjects[0];
      setSelectedSubject(initialSubj);
      queryAppliedRef.current = true;
    }
  }, [
    availableSubjects,
    searchParams,
    selectedSubject,
    focus.weakChapters,
    activeProfile?.classLevel,
  ]);

  const allowedFormatsForSubject = useMemo(
    () => getAllowedFormatsForSubject(selectedSubject),
    [selectedSubject]
  );

  // Reset selectedFormats if subject changes and any chosen format isn't supported
  useEffect(() => {
    setSelectedFormats((prev) =>
      prev.filter((fmt) => allowedFormatsForSubject.includes(fmt))
    );
  }, [allowedFormatsForSubject]);

  const subjectCatalogueChapters = useMemo(() => {
    if (!selectedSubject) return [];
    return deduplicateChapters(
      getChaptersForSubject(selectedSubject, activeProfile?.classLevel)
    );
  }, [selectedSubject, activeProfile?.classLevel]);

  const subjectEvidenceChapters = useMemo(() => {
    if (!selectedSubject) return [];
    return focus.chaptersWithMistakes.filter(
      (c) => c.subject.toLowerCase() === selectedSubject.toLowerCase()
    );
  }, [selectedSubject, focus.chaptersWithMistakes]);

  const evidenceByChapterKey = useMemo(() => {
    const map = new Map();
    for (const item of subjectEvidenceChapters) {
      map.set(item.chapter.toLowerCase(), item);
    }
    return map;
  }, [subjectEvidenceChapters]);

  const selectableChapters = useMemo(() => {
    const fromTests = focus.chaptersCovered
      .filter((c) => c.subject.toLowerCase() === selectedSubject.toLowerCase())
      .map((c) => c.chapter);

    return deduplicateChapters(
      [...subjectCatalogueChapters, ...fromTests, ...selectedChapters],
      subjectCatalogueChapters
    );
  }, [
    subjectCatalogueChapters,
    focus.chaptersCovered,
    selectedSubject,
    selectedChapters,
  ]);

  const selectedChapterKeys = useMemo(
    () => new Set(selectedChapters.map((c) => c.toLowerCase())),
    [selectedChapters]
  );

  // Determine whether the current selection has actual mistake evidence
  const matchingEvidenceForSelection = useMemo(() => {
    return subjectEvidenceChapters.filter((item) =>
      selectedChapterKeys.has(item.chapter.toLowerCase())
    );
  }, [subjectEvidenceChapters, selectedChapterKeys]);

  const isSelectionPersonalized =
    focus.hasSufficientData && matchingEvidenceForSelection.length > 0;

  const handleSubjectChange = (nextSubject) => {
    setSelectedSubject(nextSubject);
    setSelectedChapters([]);
    setCustomChapterInput('');
    setChapterNotice('');
    setGenerationError('');
  };

  const toggleChapter = (chapterName) => {
    const normalized = normalizeChapterLabel(
      chapterName,
      subjectCatalogueChapters
    );
    const key = normalized.toLowerCase();
    setChapterNotice('');
    setGenerationError('');

    setSelectedChapters((prev) =>
      prev.some((item) => item.toLowerCase() === key)
        ? prev.filter((item) => item.toLowerCase() !== key)
        : deduplicateChapters([...prev, normalized], subjectCatalogueChapters)
    );
  };

  const handleAddCustomChapter = () => {
    if (!selectedSubject) {
      setChapterNotice('Select a subject first.');
      return;
    }
    const normalized = normalizeChapterLabel(
      customChapterInput,
      selectableChapters
    );
    if (!normalized) {
      setChapterNotice('Enter a chapter name to add.');
      return;
    }
    if (selectedChapterKeys.has(normalized.toLowerCase())) {
      setChapterNotice(`"${normalized}" is already selected.`);
      setCustomChapterInput('');
      return;
    }
    setSelectedChapters((prev) =>
      deduplicateChapters([...prev, normalized], subjectCatalogueChapters)
    );
    setCustomChapterInput('');
    setChapterNotice('');
  };

  const toggleFormat = (fmt) => {
    setSelectedFormats((prev) =>
      prev.includes(fmt) ? prev.filter((item) => item !== fmt) : [...prev, fmt]
    );
  };

  const launchPracticeSession = async ({
    subject,
    chapters,
    count,
    formats,
  }) => {
    if (generationLockRef.current || generating) return;
    setGenerationError('');

    if (!subject) {
      setGenerationError('Please select a subject.');
      return;
    }
    if (!chapters || chapters.length === 0) {
      setGenerationError('Please select at least one chapter to practise.');
      return;
    }

    const countValidation = validatePracticeQuestionCount(count);
    if (!countValidation.valid) {
      setGenerationError(countValidation.error);
      return;
    }
    const validCount = countValidation.value;

    generationLockRef.current = true;
    setGenerating(true);

    try {
      const normalizedChapters = deduplicateChapters(
        chapters,
        getChaptersForSubject(subject, activeProfile?.classLevel)
      );
      const chapterKeys = new Set(normalizedChapters.map((c) => c.toLowerCase()));

      const chapterEvidence = focus.chaptersWithMistakes.filter(
        (c) =>
          c.subject.toLowerCase() === subject.toLowerCase() &&
          chapterKeys.has(c.chapter.toLowerCase())
      );

      const hasPersonalizedEvidence =
        focus.hasSufficientData && chapterEvidence.length > 0;
      const practiceMode = hasPersonalizedEvidence
        ? 'recommended'
        : focus.hasSufficientData
          ? 'custom'
          : 'general';

      const recommendationReasons = chapterEvidence.map((item) => ({
        chapter: item.chapter,
        reason: buildRecommendationReason(item),
        isRecurring: item.isRecurring,
        distinctTestsWithMistakes: item.distinctTestsWithMistakes,
        marksLost: item.marksLost,
        dominantCategory: item.dominantCategory || '',
        recentNotes: item.recentNotes || [],
      }));

      const targetMistakeCategories = Array.from(
        new Set(
          chapterEvidence
            .map((item) => item.dominantCategory)
            .filter(Boolean)
        )
      );

      // Source test IDs from logged tests covering/having mistakes in these chapters
      const sourceTestIds = Array.from(
        new Set(
          profileTests
            .filter(
              (t) =>
                collapseWhitespace(t.subject).toLowerCase() ===
                  subject.toLowerCase() &&
                ((t.chaptersTested || []).some((ch) =>
                  chapterKeys.has(collapseWhitespace(ch).toLowerCase())
                ) ||
                  (t.mistakes || []).some((m) =>
                    chapterKeys.has(collapseWhitespace(m.chapter).toLowerCase())
                  ))
            )
            .map((t) => t.id)
            .filter(Boolean)
        )
      );

      const formatsToUse =
        formats && formats.length > 0
          ? formats
          : getAllowedFormatsForSubject(subject);

      setGenerationStage(
        `Generating ${validCount} CBSE Class ${activeProfile?.classLevel || 12} ${subject} ${
          validCount === 1 ? 'question' : 'questions'
        } & running quality review...`
      );

      const aiResult = await generateValidatedPracticeSet({
        classLevel: activeProfile?.classLevel || 12,
        stream: activeProfile?.stream || null,
        board: activeProfile?.board || 'CBSE',
        subject,
        chapters: normalizedChapters,
        questionCount: validCount,
        selectedFormats: formatsToUse,
        recommendationContext: recommendationReasons,
        practiceMode,
      });

      if (!aiResult.ok) {
        setGenerationError(
          aiResult.message ||
            'Unable to generate verified practice questions right now.'
        );
        return;
      }

      setGenerationStage('Saving session...');

      const createdSession = await createPracticeSession({
        board: activeProfile?.board || 'CBSE',
        classLevel: activeProfile?.classLevel || 12,
        stream: activeProfile?.stream || null,
        subject,
        chapters: normalizedChapters,
        practiceMode,
        isPersonalized: hasPersonalizedEvidence,
        requestedFormats: formatsToUse,
        recommendationReasons,
        targetMistakeCategories,
        sourceTestIds,
        modelName: aiResult.model,
        qualityReview: aiResult.qualityReview,
        questions: aiResult.questions,
      });

      navigate(`/app/practice/session/${createdSession.id}`);
    } catch (err) {
      setGenerationError(
        err?.message || 'Unable to start practice session. Please try again.'
      );
    } finally {
      generationLockRef.current = false;
      setGenerating(false);
      setGenerationStage('');
    }
  };

  const handleApplyRecommendation = (chapterItem) => {
    setSelectedSubject(chapterItem.subject);
    const catalogue = getChaptersForSubject(
      chapterItem.subject,
      activeProfile?.classLevel
    );
    const normalized = normalizeChapterLabel(chapterItem.chapter, catalogue);
    setSelectedChapters([normalized]);
    setGenerationError('');
  };

  const handleStartRecommendedTop = () => {
    const top = focus.weakChapters?.[0];
    if (!top) return;
    // Group up to 2 top weak chapters from the same subject if available
    const sameSubjectWeak = focus.weakChapters
      .filter((w) => w.subject.toLowerCase() === top.subject.toLowerCase())
      .slice(0, 2)
      .map((w) => w.chapter);

    launchPracticeSession({
      subject: top.subject,
      chapters: sameSubjectWeak,
      count: resolvedQuestionCount,
      formats: getAllowedFormatsForSubject(top.subject),
    });
  };

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    if (tab === 'history') {
      setSearchParams({ tab: 'history' }, { replace: true });
    } else {
      setSearchParams({}, { replace: true });
    }
  };

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border pb-6">
        <div className="space-y-1">
          <p className="text-xs font-medium text-ink-muted">
            Class {activeProfile?.classLevel || 12} · {activeProfile?.board || 'CBSE'}
            {activeProfile?.stream ? ` · ${activeProfile.stream}` : ''}
            {user ? '' : ' (Demo)'}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink">
            Smart Practice
          </h1>
          <p className="text-sm text-ink-muted">
            {focus.hasSufficientData
              ? 'Targeted CBSE practice driven by your recurring mistakes and test evidence.'
              : 'Focused CBSE syllabus practice across your subjects and chapters.'}
          </p>
        </div>

        {/* Interactive Mode Tabs */}
        <div
          role="tablist"
          aria-label="Smart Practice sections"
          className="inline-flex items-center gap-1 p-1 rounded-lg bg-surface-subtle border border-border self-start sm:self-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'setup'}
            onClick={() => handleTabChange('setup')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'setup'
                ? 'bg-surface text-ink shadow-xs'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Practice Setup</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'history'}
            onClick={() => handleTabChange('history')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'history'
                ? 'bg-surface text-ink shadow-xs'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            <History className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>
              History & Analytics{sessions.length > 0 ? ` (${sessions.length})` : ''}
            </span>
          </button>
        </div>
      </header>

      {practiceFirestoreError && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-coral-soft border border-coral/30 text-sm text-coral font-medium flex items-start gap-2.5"
        >
          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{practiceFirestoreError}</span>
        </div>
      )}

      {/* Resume Incomplete Sessions Banner */}
      {!loadingSessions && inProgressSessions.length > 0 && (
        <section
          aria-label="In-progress practice sessions"
          className="bg-sage border border-border-sage rounded-[12px] p-5 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-semibold text-ink">
                Resume Incomplete Practice
              </h2>
              <p className="text-xs text-ink-muted">
                Your submitted answers are saved progressively so you can continue anytime.
              </p>
            </div>
          </div>

          <div className="divide-y divide-border-sage">
            {inProgressSessions.slice(0, 3).map((sess) => (
              <div
                key={sess.id}
                className="py-3 first:pt-1 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-0.5">
                  <p className="text-sm font-semibold text-ink break-words">
                    {sess.subject} · {(sess.chapters || []).join(', ')}
                  </p>
                  <p className="text-xs text-ink-muted tabular-nums break-words">
                    {sess.personalizationLabel || 'Practice'} ·{' '}
                    {sess.answeredCount || 0} of {sess.questionCount || 0} answered ·{' '}
                    Started {formatPracticeDate(sess.startedAtIso || sess.createdAt)}
                  </p>
                </div>
                <Link
                  to={`/app/practice/session/${sess.id}`}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-4 py-1.5 rounded-lg bg-forest hover:bg-forest-hover text-on-forest text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                >
                  <Play className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Resume Session</span>
                </Link>
              </div>
            ))}
          </div>
        </section>
      )}

      {activeTab === 'setup' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Recommendations & Subject Evidence */}
          <div className="lg:col-span-5 space-y-6">
            {/* Evidence Status Card */}
            <section className="bg-surface border border-border rounded-[12px] p-5 space-y-4">
              <div className="space-y-1.5">
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="font-display text-base font-semibold text-ink">
                    {focus.hasSufficientData
                      ? 'Recommended Weak Chapters'
                      : 'General Practice'}
                  </h2>
                  {focus.hasSufficientData && (
                    <span className="text-xs font-medium text-forest-ink">
                      Personalized
                    </span>
                  )}
                </div>
                <p className="text-xs text-ink-muted leading-relaxed">
                  {focus.hasSufficientData
                    ? focus.evidence.summary
                    : 'Personalised recommendations unlock after you record tests with chapters and mistake details. Until then, you can choose any subject and chapter for general practice.'}
                </p>
              </div>

              {loadingTests ? (
                <div className="space-y-3">
                  <div className="h-14 rounded-lg bg-surface-subtle animate-pulse" />
                  <div className="h-14 rounded-lg bg-surface-subtle animate-pulse" />
                </div>
              ) : !focus.hasSufficientData ? null : (
                <div className="space-y-4">
                  <div className="divide-y divide-border">
                    {focus.chaptersWithMistakes.slice(0, 5).map((item) => {
                      const reason = buildRecommendationReason(item);
                      const isCurrentlySelected =
                        selectedSubject.toLowerCase() === item.subject.toLowerCase() &&
                        selectedChapterKeys.has(item.chapter.toLowerCase());

                      return (
                        <div
                          key={`${item.subject}-${item.chapter}`}
                          className="py-3.5 first:pt-1 last:pb-0 space-y-2"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0 space-y-0.5">
                              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                                <p className="text-sm font-semibold text-ink break-words">
                                  {item.chapter}
                                </p>
                                {item.isRecurring && (
                                  <span className="text-[11px] font-semibold text-coral shrink-0">
                                    Recurring
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-ink-muted">{item.subject}</p>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleApplyRecommendation(item)}
                              className={`min-h-[34px] px-3 py-1 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                                isCurrentlySelected
                                  ? 'bg-forest text-on-forest border-forest'
                                  : 'bg-surface-subtle hover:bg-sage text-ink border-border'
                              }`}
                            >
                              {isCurrentlySelected ? 'Selected' : 'Select'}
                            </button>
                          </div>

                          <p className="text-xs text-ink-muted leading-relaxed tabular-nums">
                            {reason}
                          </p>

                          {item.recentNotes?.[0]?.note && (
                            <p className="text-xs text-ink-subtle italic leading-relaxed">
                              Last note: “{item.recentNotes[0].note}”
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    disabled={generating || !questionCountValidation.valid}
                    onClick={handleStartRecommendedTop}
                    className="w-full inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 rounded-lg bg-sage hover:bg-sage-strong border border-border-sage text-forest-ink text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <span>
                      Quick-start top priority ({focus.weakChapters?.[0]?.subject})
                    </span>
                    <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </button>
                </div>
              )}
            </section>

            {/* Subject-wise Weak Areas & Recurring Mistake Categories */}
            {focus.hasSufficientData && (
              <section className="bg-sage/70 border border-border-sage rounded-[12px] p-5 space-y-5">
                {focus.subjectPerformance.length > 0 && (
                  <div className="space-y-3">
                    <h2 className="font-display text-sm font-semibold text-ink">
                      Subject-Wise Performance Evidence
                    </h2>
                    <div className="divide-y divide-border-sage">
                      {focus.subjectPerformance.map((subj) => (
                        <div
                          key={subj.subject}
                          className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="font-semibold text-ink truncate">
                              {subj.subject}
                            </p>
                            <p className="text-ink-muted tabular-nums">
                              {subj.testsCount}{' '}
                              {subj.testsCount === 1 ? 'test' : 'tests'} ·{' '}
                              {subj.mistakesLoggedCount} logged{' '}
                              {subj.mistakesLoggedCount === 1 ? 'mistake' : 'mistakes'}
                            </p>
                          </div>
                          <span className="font-semibold text-forest-ink tabular-nums shrink-0">
                            {subj.overallAccuracy}%
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {focus.categoryBreakdown.length > 0 && (
                  <div className="space-y-3 pt-4 border-t border-border-sage">
                    <h2 className="font-display text-sm font-semibold text-ink">
                      Recurring Mistake Categories
                    </h2>
                    <div className="space-y-2.5">
                      {focus.categoryBreakdown.map((item) => {
                        const meta = getCategoryMeta(item.category);
                        return (
                          <div key={item.category} className="space-y-1">
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <MistakeCategoryLabel category={item.category} />
                              <span className="text-ink-muted tabular-nums shrink-0">
                                {item.marks}m ({item.share}%)
                              </span>
                            </div>
                            <div className="h-1.5 w-full rounded-full bg-surface overflow-hidden">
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
                )}
              </section>
            )}
          </div>

          {/* Right Column: Custom / Personalized Session Builder */}
          <section className="lg:col-span-7 bg-surface border border-border rounded-[12px] p-6 space-y-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border pb-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-ink">
                  Configure Practice Session
                </h2>
                <p className="text-xs text-ink-muted mt-0.5">
                  {isSelectionPersonalized
                    ? 'Personalized Practice · Targeted to your logged test mistakes in the selected chapters.'
                    : focus.hasSufficientData
                      ? 'Select chapters with recorded mistakes for personalized focus, or practise any syllabus chapter.'
                      : 'Choose a subject, chapters, question count, and format to start.'}
                </p>
              </div>
              <span className="text-xs font-semibold text-forest-ink whitespace-nowrap">
                {isSelectionPersonalized ? 'Personalized Practice' : 'General Practice'}
              </span>
            </div>

            {/* Subject Selector */}
            <div className="space-y-2">
              <label
                htmlFor="sp-subject"
                className="block text-sm font-medium text-ink"
              >
                Subject
              </label>
              <select
                id="sp-subject"
                value={selectedSubject}
                onChange={(e) => handleSubjectChange(e.target.value)}
                disabled={generating}
                className="w-full min-h-[42px] px-3.5 py-2 rounded-lg border border-border bg-canvas text-sm text-ink focus:border-forest focus:outline-none"
              >
                <option value="">Select subject</option>
                {availableSubjects.map((subj) => (
                  <option key={subj} value={subj}>
                    {subj}
                  </option>
                ))}
              </select>
            </div>

            {/* Chapters Multi-select */}
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-ink">
                  Chapters ({selectedChapters.length} selected)
                </span>
                {selectedChapters.length > 0 && (
                  <button
                    type="button"
                    disabled={generating}
                    onClick={() => setSelectedChapters([])}
                    className="text-xs font-medium text-ink-muted hover:text-ink cursor-pointer"
                  >
                    Clear selection
                  </button>
                )}
              </div>

              {!selectedSubject ? (
                <p className="p-3.5 rounded-lg bg-surface-subtle border border-border text-xs text-ink-muted">
                  Choose a subject above to view its CBSE Class{' '}
                  {activeProfile?.classLevel || 12} chapters.
                </p>
              ) : (
                <div className="space-y-3">
                  <div
                    role="group"
                    aria-label="Select chapters for practice"
                    className="flex flex-wrap gap-2"
                  >
                    {selectableChapters.map((chap) => {
                      const active = selectedChapterKeys.has(chap.toLowerCase());
                      const evidence = evidenceByChapterKey.get(chap.toLowerCase());
                      return (
                        <button
                          key={chap}
                          type="button"
                          disabled={generating}
                          aria-pressed={active}
                          onClick={() => toggleChapter(chap)}
                          className={`inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg border text-xs font-medium text-left whitespace-normal break-words transition-colors cursor-pointer ${
                            active
                              ? 'bg-forest text-on-forest border-forest'
                              : evidence
                                ? 'bg-sage/70 text-ink border-border-sage hover:bg-sage'
                                : 'bg-canvas text-ink border-border hover:bg-surface-subtle'
                          }`}
                        >
                          {active && (
                            <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          )}
                          <span>{chap}</span>
                          {evidence && (
                            <span
                              className={`text-[11px] tabular-nums ${
                                active ? 'opacity-90' : 'text-amber font-semibold'
                              }`}
                            >
                              · −{evidence.marksLost}m
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Add Custom Chapter */}
                  <div className="flex flex-col sm:flex-row gap-2 pt-1">
                    <input
                      type="text"
                      value={customChapterInput}
                      disabled={generating}
                      onChange={(e) => {
                        setCustomChapterInput(e.target.value);
                        if (chapterNotice) setChapterNotice('');
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddCustomChapter();
                        }
                      }}
                      placeholder="Add another CBSE chapter name if not listed"
                      aria-label="Custom chapter name"
                      className="flex-1 min-h-[38px] px-3.5 py-1.5 rounded-lg border border-border bg-canvas text-sm text-ink placeholder:text-ink-subtle focus:border-forest focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={generating}
                      onClick={handleAddCustomChapter}
                      className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-4 py-1.5 rounded-lg border border-border bg-surface-subtle hover:bg-sage text-xs font-semibold text-ink transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Add chapter</span>
                    </button>
                  </div>
                  {chapterNotice && (
                    <p className="text-xs text-amber">{chapterNotice}</p>
                  )}
                </div>
              )}
            </div>

            {/* Question Count */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-ink">
                  Number of Questions
                </span>
                {resolvedQuestionCount !== null && (
                  <span className="text-xs text-ink-muted tabular-nums">
                    {resolvedQuestionCount}{' '}
                    {resolvedQuestionCount === 1 ? 'question' : 'questions'}
                  </span>
                )}
              </div>

              <div
                role="group"
                aria-label="Number of questions"
                className="grid grid-cols-2 sm:grid-cols-4 gap-2.5"
              >
                {QUESTION_COUNT_PRESETS.map((cnt) => {
                  const active = questionCountMode === String(cnt);
                  return (
                    <button
                      key={cnt}
                      type="button"
                      disabled={generating}
                      aria-pressed={active}
                      onClick={() => {
                        setQuestionCountMode(String(cnt));
                        if (generationError) setGenerationError('');
                      }}
                      className={`min-h-[42px] px-3 py-2 rounded-lg border text-sm font-semibold tabular-nums transition-colors cursor-pointer ${
                        active
                          ? 'bg-forest text-on-forest border-forest'
                          : 'bg-canvas text-ink border-border hover:bg-surface-subtle'
                      }`}
                    >
                      {cnt} Questions
                    </button>
                  );
                })}

                <button
                  type="button"
                  disabled={generating}
                  aria-pressed={questionCountMode === 'custom'}
                  onClick={() => {
                    setQuestionCountMode('custom');
                    if (generationError) setGenerationError('');
                  }}
                  className={`min-h-[42px] px-3 py-2 rounded-lg border text-sm font-semibold transition-colors cursor-pointer ${
                    questionCountMode === 'custom'
                      ? 'bg-forest text-on-forest border-forest'
                      : 'bg-canvas text-ink border-border hover:bg-surface-subtle'
                  }`}
                >
                  Custom
                </button>
              </div>

              {questionCountMode === 'custom' && (
                <div className="pt-1 space-y-1.5">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                    <label
                      htmlFor="custom-question-count"
                      className="text-xs font-medium text-ink-muted shrink-0"
                    >
                      Custom count ({MIN_PRACTICE_QUESTION_COUNT}–{MAX_PRACTICE_QUESTION_COUNT})
                    </label>
                    <input
                      id="custom-question-count"
                      type="text"
                      inputMode="numeric"
                      disabled={generating}
                      value={customQuestionCountInput}
                      onChange={(e) => {
                        setCustomQuestionCountInput(e.target.value);
                        if (generationError) setGenerationError('');
                      }}
                      placeholder={`Enter ${MIN_PRACTICE_QUESTION_COUNT}–${MAX_PRACTICE_QUESTION_COUNT}`}
                      aria-invalid={!questionCountValidation.valid}
                      aria-describedby="custom-question-count-hint"
                      className={`w-full sm:w-36 min-h-[40px] px-3 py-1.5 rounded-lg border bg-canvas text-sm text-ink tabular-nums placeholder:text-ink-subtle focus:outline-none ${
                        questionCountValidation.valid
                          ? 'border-border focus:border-forest'
                          : 'border-coral focus:border-coral'
                      }`}
                    />
                  </div>
                  <p id="custom-question-count-hint" className="text-xs text-ink-muted">
                    Enter any whole number from {MIN_PRACTICE_QUESTION_COUNT} to{' '}
                    {MAX_PRACTICE_QUESTION_COUNT}.
                  </p>
                  {!questionCountValidation.valid && (
                    <p role="alert" className="text-xs text-coral font-medium">
                      {questionCountValidation.error}
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Format Focus */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-ink">
                  Question Formats
                </span>
                <span className="text-xs text-ink-muted">
                  {selectedFormats.length === 0
                    ? 'Mixed CBSE Pattern'
                    : `${selectedFormats.length} selected`}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={generating}
                  onClick={() => setSelectedFormats([])}
                  className={`min-h-[36px] px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    selectedFormats.length === 0
                      ? 'bg-forest text-on-forest border-forest'
                      : 'bg-canvas text-ink border-border hover:bg-surface-subtle'
                  }`}
                >
                  Mixed CBSE Pattern
                </button>
                {allowedFormatsForSubject.map((fmt) => {
                  const active = selectedFormats.includes(fmt);
                  return (
                    <button
                      key={fmt}
                      type="button"
                      disabled={generating}
                      onClick={() => toggleFormat(fmt)}
                      className={`min-h-[36px] px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-forest text-on-forest border-forest'
                          : 'bg-canvas text-ink border-border hover:bg-surface-subtle'
                      }`}
                    >
                      {fmt}
                    </button>
                  );
                })}
              </div>
            </div>

            {generationError && (
              <div
                role="alert"
                className="p-3.5 rounded-lg bg-coral-soft border border-coral/30 text-xs text-coral font-medium leading-relaxed"
              >
                {generationError}
              </div>
            )}

            {generating && generationStage && (
              <div
                role="status"
                className="p-3.5 rounded-lg bg-sage border border-border-sage text-xs text-ink font-medium"
              >
                {generationStage}
              </div>
            )}

            <div className="pt-2 border-t border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs text-ink-muted">
                Solutions and rubrics remain hidden until you submit each answer.
              </p>
              <button
                type="button"
                disabled={
                  generating ||
                  !selectedSubject ||
                  selectedChapters.length === 0 ||
                  !questionCountValidation.valid
                }
                onClick={() =>
                  launchPracticeSession({
                    subject: selectedSubject,
                    chapters: selectedChapters,
                    count: resolvedQuestionCount,
                    formats: selectedFormats,
                  })
                }
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-lg bg-forest hover:bg-forest-hover text-on-forest text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                <span>
                  {generating
                    ? 'Preparing Session...'
                    : isSelectionPersonalized
                      ? 'Start Personalized Practice'
                      : 'Start General Practice'}
                </span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </button>
            </div>
          </section>
        </div>
      ) : (
        /* Practice History & Analytics Tab */
        <div className="space-y-8">
          {/* Practice Summary Strip */}
          <section
            aria-label="Practice analytics overview"
            className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
          >
            <div className="bg-surface border border-border rounded-[12px] p-5 space-y-1.5">
              <p className="text-xs font-medium text-ink-muted">Practice Sessions</p>
              <p className="font-display text-2xl font-bold text-ink tabular-nums">
                {practiceAnalytics.sessionsCount}
              </p>
              <p className="text-xs text-ink-muted tabular-nums">
                {practiceAnalytics.completedSessionsCount} completed ·{' '}
                {practiceAnalytics.inProgressSessionsCount} in progress
              </p>
            </div>

            <div className="bg-surface border border-border rounded-[12px] p-5 space-y-1.5">
              <p className="text-xs font-medium text-ink-muted">Questions Attempted</p>
              <p className="font-display text-2xl font-bold text-ink tabular-nums">
                {practiceAnalytics.totalQuestionsAttempted}
              </p>
              <p className="text-xs text-ink-muted tabular-nums">
                Out of {practiceAnalytics.totalQuestionsGenerated} generated
              </p>
            </div>

            <div className="bg-surface border border-border rounded-[12px] p-5 space-y-1.5">
              <p className="text-xs font-medium text-ink-muted">Practice Accuracy</p>
              <p className="font-display text-2xl font-bold text-forest-ink tabular-nums">
                {practiceAnalytics.overallAccuracy !== null
                  ? `${practiceAnalytics.overallAccuracy}%`
                  : '—'}
              </p>
              <p className="text-xs text-ink-muted tabular-nums">
                {practiceAnalytics.hasEvaluatedEvidence
                  ? `${practiceAnalytics.totalMarksAwarded} / ${practiceAnalytics.totalAttemptedMaxMarks} marks`
                  : 'Submit answers to record accuracy'}
              </p>
            </div>

            <div className="bg-sage border border-border-sage rounded-[12px] p-5 space-y-1.5">
              <p className="text-xs font-medium text-ink-muted">Repeated Chapters</p>
              <p className="font-display text-2xl font-bold text-ink tabular-nums">
                {practiceAnalytics.chapterProgression.length}
              </p>
              <p className="text-xs text-ink-muted">
                Chapters with 2+ evaluated sessions
              </p>
            </div>
          </section>

          {/* Session History Table */}
          <section className="bg-surface border border-border rounded-[12px] overflow-hidden">
            <div className="px-5 py-4 border-b border-border flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-semibold text-ink">
                  Practice History
                </h2>
                <p className="text-xs text-ink-muted">
                  Resume incomplete sessions or revisit submitted answers and worked explanations.
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleTabChange('setup')}
                className="text-xs font-semibold text-forest-ink hover:underline cursor-pointer"
              >
                Start new session
              </button>
            </div>

            {loadingSessions ? (
              <div className="divide-y divide-border">
                {[0, 1, 2].map((r) => (
                  <div key={r} className="px-5 py-4 flex justify-between gap-4">
                    <div className="h-4 w-56 bg-surface-subtle rounded animate-pulse" />
                    <div className="h-4 w-20 bg-surface-subtle rounded animate-pulse" />
                  </div>
                ))}
              </div>
            ) : sessions.length === 0 ? (
              <div className="px-6 py-12 text-center space-y-3">
                <p className="text-sm font-medium text-ink">
                  No Smart Practice sessions recorded yet.
                </p>
                <button
                  type="button"
                  onClick={() => handleTabChange('setup')}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-forest-ink hover:underline cursor-pointer"
                >
                  <span>Start your first Smart Practice session</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-border bg-surface-subtle/60 text-xs font-medium text-ink-muted">
                      <th className="py-3 px-5">Subject & Chapters</th>
                      <th className="py-3 px-4 hidden sm:table-cell">Date</th>
                      <th className="py-3 px-4 text-right">Attempted</th>
                      <th className="py-3 px-4 text-right">Score</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {sessions.map((sess) => {
                      const attempted = sess.answeredCount || 0;
                      const totalQ = sess.questionCount || sess.questions?.length || 0;
                      const accuracyText =
                        attempted > 0 && sess.accuracy !== null && sess.accuracy !== undefined
                          ? `${sess.accuracy}%`
                          : 'No answers yet';
                      const isCompleted = sess.status === 'completed';

                      return (
                        <tr
                          key={sess.id}
                          onClick={() => navigate(`/app/practice/session/${sess.id}`)}
                          className="hover:bg-surface-subtle/60 transition-colors cursor-pointer group"
                        >
                          <td className="py-4 px-5">
                            <p className="text-sm font-semibold text-ink group-hover:text-forest-ink">
                              {sess.subject}
                            </p>
                            <p className="text-xs text-ink-muted mt-0.5">
                              {(sess.chapters || []).join(', ')} · {totalQ}{' '}
                              {totalQ === 1 ? 'question' : 'questions'} ·{' '}
                              {sess.personalizationLabel || 'Practice'}
                            </p>
                          </td>
                          <td className="py-4 px-4 text-xs text-ink-muted hidden sm:table-cell whitespace-nowrap">
                            {formatPracticeDate(sess.startedAtIso || sess.createdAt)}
                          </td>
                          <td className="py-4 px-4 text-right text-sm text-ink tabular-nums whitespace-nowrap">
                            {attempted} / {totalQ}
                          </td>
                          <td className="py-4 px-4 text-right tabular-nums whitespace-nowrap">
                            <p className="text-sm font-semibold text-ink">
                              {sess.marksAwarded ?? 0} / {sess.totalMaxMarks ?? 0}
                            </p>
                            <p className="text-xs text-ink-muted">{accuracyText}</p>
                          </td>
                          <td className="py-4 px-4 whitespace-nowrap text-xs font-semibold">
                            <span
                              className={
                                isCompleted ? 'text-forest-ink' : 'text-amber'
                              }
                            >
                              {isCompleted ? 'Completed' : 'In Progress'}
                            </span>
                          </td>
                          <td className="py-4 px-5 text-right whitespace-nowrap">
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-forest-ink">
                              <span>{isCompleted ? 'Review' : 'Resume'}</span>
                              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Practice Performance Insights */}
          {!practiceAnalytics.hasEvaluatedEvidence ? (
            <section className="bg-surface border border-border rounded-[12px] p-6 text-center space-y-2">
              <BarChart3 className="w-5 h-5 text-ink-muted mx-auto" aria-hidden="true" />
              <h2 className="font-display text-base font-semibold text-ink">
                Performance Insights Waiting on Practice Attempts
              </h2>
              <p className="text-xs text-ink-muted max-w-lg mx-auto leading-relaxed">
                Subject accuracy, chapter accuracy, question-format breakdown, and attempt-over-attempt progress appear here once you submit answers in a Smart Practice session.
              </p>
            </section>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Subject & Chapter Accuracy */}
              <div className="lg:col-span-7 space-y-6">
                <section className="bg-surface border border-border rounded-[12px] overflow-hidden">
                  <div className="px-5 py-4 border-b border-border">
                    <h2 className="font-display text-base font-semibold text-ink">
                      Accuracy by Subject
                    </h2>
                  </div>
                  <div className="divide-y divide-border">
                    {practiceAnalytics.accuracyBySubject.map((item) => (
                      <div
                        key={item.subject}
                        className="px-5 py-3.5 flex items-center justify-between gap-4"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-ink truncate">
                            {item.subject}
                          </p>
                          <p className="text-xs text-ink-muted tabular-nums">
                            {item.sessionsCount}{' '}
                            {item.sessionsCount === 1 ? 'session' : 'sessions'} ·{' '}
                            {item.questionsAttempted} questions
                          </p>
                        </div>
                        <div className="text-right tabular-nums shrink-0">
                          <p className="text-sm font-semibold text-forest-ink">
                            {item.accuracy}%
                          </p>
                          <p className="text-xs text-ink-muted">
                            {item.marksAwarded} / {item.maxMarks}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="bg-surface border border-border rounded-[12px] overflow-hidden">
                  <div className="px-5 py-4 border-b border-border">
                    <h2 className="font-display text-base font-semibold text-ink">
                      Accuracy by Chapter
                    </h2>
                  </div>
                  <div className="divide-y divide-border">
                    {practiceAnalytics.accuracyByChapter.map((item) => (
                      <div
                        key={`${item.subject}-${item.chapter}`}
                        className="px-5 py-3.5 flex items-center justify-between gap-4"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-ink truncate">
                            {item.chapter}
                          </p>
                          <p className="text-xs text-ink-muted tabular-nums">
                            {item.subject} · {item.questionsAttempted}{' '}
                            {item.questionsAttempted === 1 ? 'question' : 'questions'}
                          </p>
                        </div>
                        <div className="text-right tabular-nums shrink-0">
                          <p className="text-sm font-semibold text-forest-ink">
                            {item.accuracy}%
                          </p>
                          <p className="text-xs text-ink-muted">
                            {item.marksAwarded} / {item.maxMarks}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              </div>

              {/* Format Accuracy, Mistakes, & Chapter Progression */}
              <div className="lg:col-span-5 space-y-6">
                <section className="bg-surface border border-border rounded-[12px] p-5 space-y-4">
                  <h2 className="font-display text-base font-semibold text-ink">
                    Accuracy by Question Format
                  </h2>
                  <div className="divide-y divide-border">
                    {practiceAnalytics.accuracyByFormat.map((fmt) => (
                      <div
                        key={fmt.format}
                        className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3 text-sm"
                      >
                        <div>
                          <p className="font-medium text-ink">{fmt.format}</p>
                          <p className="text-xs text-ink-muted tabular-nums">
                            {fmt.questionsAttempted} attempted · {fmt.marksAwarded} /{' '}
                            {fmt.maxMarks}
                          </p>
                        </div>
                        <span className="font-semibold text-forest-ink tabular-nums">
                          {fmt.accuracy}%
                        </span>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="bg-sage/70 border border-border-sage rounded-[12px] p-5 space-y-4">
                  <h2 className="font-display text-base font-semibold text-ink">
                    Mistake Patterns in Practice
                  </h2>
                  {practiceAnalytics.mistakeCategoryBreakdown.length === 0 ? (
                    <p className="text-xs text-ink-muted">
                      No practice mistakes recorded yet across your evaluated answers.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {practiceAnalytics.mistakeCategoryBreakdown.map((item) => {
                        const meta = getCategoryMeta(item.category);
                        return (
                          <div key={item.category} className="space-y-1">
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <MistakeCategoryLabel category={item.category} />
                              <span className="text-ink-muted tabular-nums shrink-0">
                                {item.count}x · −{item.marksLost}m ({item.share}%)
                              </span>
                            </div>
                            <div className="h-1.5 w-full rounded-full bg-surface overflow-hidden">
                              <div
                                className={`h-full rounded-full ${meta.barClass}`}
                                style={{ width: `${item.share}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>

                <section className="bg-surface border border-border rounded-[12px] p-5 space-y-3">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-forest-ink shrink-0" aria-hidden="true" />
                    <h2 className="font-display text-base font-semibold text-ink">
                      Chapter Progress Over Repeated Attempts
                    </h2>
                  </div>

                  {practiceAnalytics.chapterProgression.length === 0 ? (
                    <p className="text-xs text-ink-muted leading-relaxed">
                      Practise the same chapter in at least 2 separate sessions to measure attempt-over-attempt improvement.
                    </p>
                  ) : (
                    <div className="divide-y divide-border">
                      {practiceAnalytics.chapterProgression.map((prog) => (
                        <div
                          key={`${prog.subject}-${prog.chapter}`}
                          className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-ink truncate">
                              {prog.chapter}
                            </p>
                            <p className="text-xs text-ink-muted tabular-nums">
                              {prog.subject} · {prog.sessionsCount} sessions ·{' '}
                              {prog.firstAccuracy}% → {prog.latestAccuracy}%
                            </p>
                          </div>
                          <span
                            className={`text-xs font-semibold tabular-nums whitespace-nowrap shrink-0 ${
                              prog.delta > 0
                                ? 'text-forest-ink'
                                : prog.delta < 0
                                  ? 'text-coral'
                                  : 'text-ink-muted'
                            }`}
                          >
                            {prog.delta > 0 ? `+${prog.delta}%` : `${prog.delta}%`}{' '}
                            ({prog.trend})
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
