import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import MistakeCategoryLabel from '../components/MistakeCategoryIndicator';
import { useAuth } from '../context/AuthContext';
import { usePractice } from '../context/PracticeContext';
import { useProfile } from '../context/ProfileContext';
import { evaluatePracticeAnswerWithGemini } from '../lib/smartPracticeAi';
import {
  computeSessionSummaryMetrics,
  evaluateNumericalDeterministically,
  formatPracticeDate,
} from '../utils/practiceAnalytics';

function OutcomeStatus({ outcome, marksAwarded, maxMarks, compact = false }) {
  if (outcome === 'correct') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-forest-ink tabular-nums">
        <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>
          {compact
            ? `Correct · ${marksAwarded}/${maxMarks}`
            : `Correct · ${marksAwarded} / ${maxMarks} marks`}
        </span>
      </span>
    );
  }
  if (outcome === 'partial') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-amber tabular-nums">
        <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>
          {compact
            ? `Partially Correct · ${marksAwarded}/${maxMarks}`
            : `Partially Correct · ${marksAwarded} / ${maxMarks} marks`}
        </span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-coral tabular-nums">
      <XCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
      <span>
        {compact
          ? `Incorrect · ${marksAwarded}/${maxMarks}`
          : `Incorrect · ${marksAwarded} / ${maxMarks} marks`}
      </span>
    </span>
  );
}

export default function PracticeSessionPage() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { activeProfile } = useProfile();
  const {
    getSessionById,
    fetchSessionById,
    saveQuestionResponse,
    completePracticeSession,
    loadingSessions,
  } = usePractice();

  const session = getSessionById(sessionId);
  const [fetchingDirect, setFetchingDirect] = useState(false);
  const [loadError, setLoadError] = useState('');

  const [currentIndex, setCurrentIndex] = useState(0);
  const [draftAnswers, setDraftAnswers] = useState({});
  const [submittingAnswer, setSubmittingAnswer] = useState(false);
  const [completingSession, setCompletingSession] = useState(false);
  const [actionError, setActionError] = useState('');
  const [saveStatusNote, setSaveStatusNote] = useState('');
  const [showEndConfirm, setShowEndConfirm] = useState(false);
  const [pendingSaveRetry, setPendingSaveRetry] = useState(null);

  // Completed-session accordion state: every question starts collapsed
  const [expandedQuestionIds, setExpandedQuestionIds] = useState(() => new Set());

  const initialIndexSetRef = useRef(false);

  // Fetch directly from Firestore if refreshed or navigated directly
  useEffect(() => {
    if (session || loadingSessions) return;
    let cancelled = false;
    setFetchingDirect(true);
    setLoadError('');

    fetchSessionById(sessionId)
      .then((found) => {
        if (cancelled) return;
        if (!found) {
          setLoadError('Practice session not found or you do not have access to it.');
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(err?.message || 'Unable to load this practice session.');
      })
      .finally(() => {
        if (!cancelled) setFetchingDirect(false);
      });

    return () => {
      cancelled = true;
    };
  }, [session, sessionId, loadingSessions, fetchSessionById]);

  // Jump to first unanswered question once when resuming an in-progress session
  useEffect(() => {
    if (!session || initialIndexSetRef.current) return;
    initialIndexSetRef.current = true;
    const questions = session.questions || [];
    const responses = session.responses || {};
    const firstUnanswered = questions.findIndex((q) => !responses[q.id]?.evaluated);
    setCurrentIndex(firstUnanswered >= 0 ? firstUnanswered : 0);
  }, [session]);

  const isCompleted = session?.status === 'completed';

  // Ensure all completed-session review rows start collapsed on load or reopen
  useEffect(() => {
    setExpandedQuestionIds(new Set());
  }, [sessionId, isCompleted]);

  const toggleReviewQuestion = (questionId) => {
    setExpandedQuestionIds((prev) => {
      const next = new Set(prev);
      if (next.has(questionId)) {
        next.delete(questionId);
      } else {
        next.add(questionId);
      }
      return next;
    });
  };

  const questions = session?.questions || [];
  const responses = session?.responses || {};
  const metrics = useMemo(
    () => computeSessionSummaryMetrics(questions, responses),
    [questions, responses]
  );

  const currentQuestion = questions[currentIndex] || null;
  const currentResponse = currentQuestion ? responses[currentQuestion.id] : null;
  const currentDraft = currentQuestion ? draftAnswers[currentQuestion.id] ?? '' : '';

  const setDraftForCurrent = (value) => {
    if (!currentQuestion) return;
    setActionError('');
    setDraftAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: value,
    }));
  };

  const handleSubmitCurrentAnswer = async (e) => {
    e?.preventDefault?.();
    if (!session || !currentQuestion || currentResponse?.evaluated || submittingAnswer) {
      return;
    }

    const answerText = String(currentDraft || '').trim();
    if (!answerText) {
      setActionError('Please enter or select an answer before submitting.');
      return;
    }

    setSubmittingAnswer(true);
    setActionError('');
    setSaveStatusNote('');
    setPendingSaveRetry(null);

    try {
      let evaluationResult;

      if (currentQuestion.format === 'MCQ') {
        const chosen = answerText.toUpperCase();
        const correct = String(currentQuestion.correctAnswer || '').toUpperCase();
        const isCorrect = chosen === correct;
        const chosenOpt = (currentQuestion.options || []).find((o) => o.id === chosen);
        const correctOpt = (currentQuestion.options || []).find((o) => o.id === correct);

        evaluationResult = {
          marksAwarded: isCorrect ? currentQuestion.maxMarks : 0,
          maxMarks: currentQuestion.maxMarks,
          isCorrect,
          outcome: isCorrect ? 'correct' : 'incorrect',
          feedback: isCorrect
            ? `Option ${correct} (${correctOpt?.text || ''}) is correct.`
            : `You selected Option ${chosen} (${chosenOpt?.text || ''}), whereas Option ${correct} (${correctOpt?.text || ''}) is correct.`,
          whatWasRight: isCorrect
            ? `Correctly identified Option ${correct}.`
            : 'Attempted the question; review the concept step below.',
          whatNeedsCorrection: isCorrect
            ? 'No corrections needed.'
            : `Compare Option ${chosen} against Option ${correct} in the worked explanation below.`,
          identifiedMistakeCategory: isCorrect
            ? 'None'
            : currentQuestion.targetMistakeFocus &&
                ['Formula / Sign Slip', 'Conceptual Gap', 'Calculation Error', 'Misread Question', 'Time Pressure'].includes(
                  currentQuestion.targetMistakeFocus
                )
              ? currentQuestion.targetMistakeFocus
              : 'Conceptual Gap',
          evaluationMethod: 'exact-mcq',
        };
      } else if (currentQuestion.format === 'Numerical') {
        const detCheck = evaluateNumericalDeterministically(
          answerText,
          currentQuestion
        );

        if (detCheck.status === 'matched') {
          evaluationResult = {
            marksAwarded: currentQuestion.maxMarks,
            maxMarks: currentQuestion.maxMarks,
            isCorrect: true,
            outcome: 'correct',
            feedback: `Your numerical value (${answerText}) matches the expected answer (${currentQuestion.correctAnswer}) within rounding tolerance.`,
            whatWasRight: 'Accurate numerical value and sign.',
            whatNeedsCorrection: 'No corrections needed.',
            identifiedMistakeCategory: 'None',
            evaluationMethod: 'numerical-match',
          };
        } else if (detCheck.status === 'sign_slip') {
          evaluationResult = {
            marksAwarded: 0,
            maxMarks: currentQuestion.maxMarks,
            isCorrect: false,
            outcome: 'incorrect',
            feedback: `Magnitude matches, but the sign is reversed compared to ${currentQuestion.correctAnswer}.`,
            whatWasRight: 'Correct numerical magnitude.',
            whatNeedsCorrection: 'Check sign conventions and formula direction.',
            identifiedMistakeCategory: 'Formula / Sign Slip',
            evaluationMethod: 'numerical-match',
          };
        } else if (detCheck.status === 'mismatch') {
          evaluationResult = {
            marksAwarded: 0,
            maxMarks: currentQuestion.maxMarks,
            isCorrect: false,
            outcome: 'incorrect',
            feedback: `Your submitted value (${answerText}) differs from the expected answer (${currentQuestion.correctAnswer}).`,
            whatWasRight: 'Numerical value submitted.',
            whatNeedsCorrection:
              'Verify substitution, units, and arithmetic steps against the worked solution.',
            identifiedMistakeCategory: 'Calculation Error',
            evaluationMethod: 'numerical-match',
          };
        } else {
          const aiEval = await evaluatePracticeAnswerWithGemini({
            classLevel: session.classLevel || activeProfile?.classLevel || 12,
            stream: session.stream ?? activeProfile?.stream ?? null,
            board: session.board || 'CBSE',
            subject: session.subject,
            question: currentQuestion,
            studentAnswer: answerText,
          });
          if (!aiEval.ok) {
            setActionError(
              aiEval.message || 'Unable to evaluate this numerical answer right now.'
            );
            return;
          }
          evaluationResult = aiEval;
        }
      } else {
        const aiEval = await evaluatePracticeAnswerWithGemini({
          classLevel: session.classLevel || activeProfile?.classLevel || 12,
          stream: session.stream ?? activeProfile?.stream ?? null,
          board: session.board || 'CBSE',
          subject: session.subject,
          question: currentQuestion,
          studentAnswer: answerText,
        });
        if (!aiEval.ok) {
          setActionError(
            aiEval.message || 'Unable to evaluate your answer right now.'
          );
          return;
        }
        evaluationResult = aiEval;
      }

      const responsePayload = {
        questionId: currentQuestion.id,
        submittedAnswer: answerText,
        submittedAt: new Date().toISOString(),
        evaluated: true,
        marksAwarded: evaluationResult.marksAwarded,
        maxMarks: currentQuestion.maxMarks,
        isCorrect: evaluationResult.isCorrect,
        outcome: evaluationResult.outcome,
        feedback: evaluationResult.feedback,
        whatWasRight: evaluationResult.whatWasRight,
        whatNeedsCorrection: evaluationResult.whatNeedsCorrection,
        identifiedMistakeCategory: evaluationResult.identifiedMistakeCategory,
        evaluationMethod: evaluationResult.evaluationMethod,
      };

      try {
        await saveQuestionResponse(
          session.id,
          currentQuestion.id,
          responsePayload
        );
        setSaveStatusNote(
          user ? 'Answer saved to Firestore.' : 'Answer saved to demo session.'
        );
      } catch (saveErr) {
        setPendingSaveRetry({
          questionId: currentQuestion.id,
          payload: responsePayload,
        });
        setActionError(
          saveErr?.message ||
            'Evaluated your answer, but saving to Firestore failed. Use Retry Save below so your answer is not lost.'
        );
      }
    } catch (err) {
      setActionError(err?.message || 'Could not evaluate answer.');
    } finally {
      setSubmittingAnswer(false);
    }
  };

  const handleRetrySave = async () => {
    if (!pendingSaveRetry || !session) return;
    setActionError('');
    setSubmittingAnswer(true);
    try {
      await saveQuestionResponse(
        session.id,
        pendingSaveRetry.questionId,
        pendingSaveRetry.payload
      );
      setPendingSaveRetry(null);
      setSaveStatusNote('Answer saved to Firestore.');
    } catch (err) {
      setActionError(err?.message || 'Retry save failed.');
    } finally {
      setSubmittingAnswer(false);
    }
  };

  const handleCompleteSession = async () => {
    if (!session || completingSession) return;
    setCompletingSession(true);
    setActionError('');
    try {
      await completePracticeSession(session.id);
      setShowEndConfirm(false);
    } catch (err) {
      setActionError(err?.message || 'Unable to mark session completed.');
    } finally {
      setCompletingSession(false);
    }
  };

  if (loadingSessions || fetchingDirect) {
    return (
      <div className="bg-surface border border-border rounded-[12px] p-8 sm:p-10 text-center space-y-2">
        <p className="text-sm font-medium text-ink">
          Loading Smart Practice session...
        </p>
      </div>
    );
  }

  if (loadError || !session) {
    return (
      <div className="bg-surface border border-border rounded-[12px] p-6 sm:p-10 text-center space-y-4 max-w-xl mx-auto">
        <h1 className="font-display text-xl font-bold text-ink">
          Practice session unavailable
        </h1>
        <p className="text-sm text-ink-muted">
          {loadError || 'This Smart Practice session could not be found.'}
        </p>
        <Link
          to="/app/practice"
          className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-lg bg-forest text-on-forest text-sm font-semibold hover:bg-forest-hover"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Smart Practice</span>
        </Link>
      </div>
    );
  }

  // COMPLETED SESSION REVIEW VIEW (Collapsible Question Accordion)
  if (isCompleted) {
    const firstChapter = session.chapters?.[0] || '';
    const practiceAgainUrl = `/app/practice?subject=${encodeURIComponent(
      session.subject
    )}${firstChapter ? `&chapter=${encodeURIComponent(firstChapter)}` : ''}`;

    return (
      <div className="space-y-6 sm:space-y-8 max-w-4xl min-w-0">
        <header className="space-y-3 border-b border-border pb-5 sm:pb-6">
          <Link
            to="/app/practice?tab=history"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Back to Practice History</span>
          </Link>

          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1.5 min-w-0">
              <p className="text-xs font-medium text-forest-ink">
                {session.personalizationLabel || 'Smart Practice'} · Completed
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink break-words">
                {session.subject} Session Review
              </h1>
              <p className="text-xs sm:text-sm text-ink-muted leading-relaxed break-words">
                Chapters: {(session.chapters || []).join(' · ')} ·{' '}
                {metrics.totalQuestions}{' '}
                {metrics.totalQuestions === 1 ? 'question' : 'questions'} ·{' '}
                {formatPracticeDate(session.completedAtIso || session.startedAtIso)}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Link
                to={practiceAgainUrl}
                className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 rounded-lg bg-forest hover:bg-forest-hover text-on-forest text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                <span>Practice Again</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </header>

        {/* Session Summary Strip — always visible */}
        <section
          aria-label="Completed session summary"
          className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4"
        >
          <div className="bg-surface border border-border rounded-[12px] p-4 sm:p-5 space-y-1 min-w-0">
            <p className="text-xs font-medium text-ink-muted">Total Score</p>
            <p className="font-display text-xl sm:text-2xl font-bold text-ink tabular-nums">
              {metrics.marksAwarded} / {metrics.totalMaxMarks}
            </p>
            <p className="text-xs text-ink-muted">Marks awarded</p>
          </div>

          <div className="bg-surface border border-border rounded-[12px] p-4 sm:p-5 space-y-1 min-w-0">
            <p className="text-xs font-medium text-ink-muted">Session Accuracy</p>
            <p className="font-display text-xl sm:text-2xl font-bold text-forest-ink tabular-nums">
              {session.accuracy !== null && session.accuracy !== undefined
                ? `${session.accuracy}%`
                : '—'}
            </p>
            <p className="text-xs text-ink-muted">
              {metrics.answeredCount > 0 ? 'Based on total marks' : 'No answers submitted'}
            </p>
          </div>

          <div className="bg-surface border border-border rounded-[12px] p-4 sm:p-5 space-y-1 min-w-0">
            <p className="text-xs font-medium text-ink-muted">Attempted</p>
            <p className="font-display text-xl sm:text-2xl font-bold text-ink tabular-nums">
              {metrics.answeredCount} / {metrics.totalQuestions}
            </p>
            <p className="text-xs text-ink-muted tabular-nums">
              {metrics.unansweredCount} unanswered
            </p>
          </div>

          <div className="bg-sage border border-border-sage rounded-[12px] p-4 sm:p-5 space-y-1 min-w-0">
            <p className="text-xs font-medium text-ink-muted">Practice Basis</p>
            <p className="font-display text-sm sm:text-base font-bold text-ink break-words">
              {session.personalizationLabel || 'Smart Practice'}
            </p>
            <p className="text-xs text-ink-muted">
              Class {session.classLevel} · {session.board || 'CBSE'}
            </p>
          </div>
        </section>

        {session.qualityReview?.note && (
          <p className="px-4 py-3 rounded-lg bg-surface-subtle border border-border text-xs text-ink-muted leading-relaxed break-words">
            <span className="font-semibold text-ink">Quality Check:</span>{' '}
            {session.qualityReview.note}
          </p>
        )}

        {/* Question-by-Question Collapsible Review */}
        <section className="space-y-3 sm:space-y-4">
          <div className="space-y-0.5">
            <h2 className="font-display text-lg font-semibold text-ink">
              Questions, Answers & Worked Explanations
            </h2>
            <p className="text-xs text-ink-muted">
              Select any question below to inspect your answer, evaluation feedback, and worked solution.
            </p>
          </div>

          <div className="space-y-3">
            {questions.map((q, idx) => {
              const resp = responses[q.id];
              const isAnswered = Boolean(resp?.evaluated);
              const isExpanded = expandedQuestionIds.has(q.id);
              const correctOptText =
                q.format === 'MCQ'
                  ? (q.options || []).find((o) => o.id === q.correctAnswer)?.text
                  : null;

              const triggerId = `review-trigger-${q.id}`;
              const panelId = `review-panel-${q.id}`;

              return (
                <article
                  key={q.id}
                  className="bg-surface border border-border rounded-[12px] overflow-hidden"
                >
                  {/* Collapsed Accordion Header Row */}
                  <button
                    type="button"
                    id={triggerId}
                    aria-expanded={isExpanded}
                    aria-controls={panelId}
                    onClick={() => toggleReviewQuestion(q.id)}
                    className="w-full text-left px-4 py-3.5 sm:px-5 sm:py-4 flex items-center justify-between gap-3 hover:bg-surface-subtle/60 transition-colors cursor-pointer min-h-[56px]"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                        <span className="text-sm font-semibold text-ink tabular-nums shrink-0">
                          Question {idx + 1}
                        </span>
                        <span className="text-xs text-ink-muted break-words min-w-0">
                          {q.chapter} · {q.format}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        {isAnswered ? (
                          <OutcomeStatus
                            outcome={resp.outcome}
                            marksAwarded={resp.marksAwarded}
                            maxMarks={q.maxMarks}
                            compact
                          />
                        ) : (
                          <span className="text-xs font-medium text-ink-muted tabular-nums">
                            Not Attempted · 0/{q.maxMarks}
                          </span>
                        )}
                      </div>
                    </div>

                    <ChevronDown
                      className={`w-4 h-4 text-ink-muted shrink-0 transition-transform duration-150 ${
                        isExpanded ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>

                  {/* Collapsible Detail Panel */}
                  <div
                    id={panelId}
                    role="region"
                    aria-labelledby={triggerId}
                    aria-hidden={!isExpanded}
                    className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
                      isExpanded
                        ? 'grid-rows-[1fr] opacity-100'
                        : 'grid-rows-[0fr] opacity-0 invisible'
                    }`}
                  >
                    <div className="overflow-hidden">
                      <div className="px-4 pb-5 pt-4 sm:px-5 sm:pb-6 border-t border-border space-y-4">
                        <div className="space-y-1 text-xs text-ink-muted">
                          <p className="tabular-nums break-words">
                            {q.difficulty} · {q.maxMarks}{' '}
                            {q.maxMarks === 1 ? 'mark' : 'marks'}
                          </p>
                          {q.learningObjective && (
                            <p className="text-ink-subtle break-words">
                              Objective: {q.learningObjective}
                            </p>
                          )}
                        </div>

                        {q.caseContext && (
                          <div className="p-3.5 sm:p-4 rounded-lg bg-surface-subtle border border-border text-sm text-ink leading-relaxed break-words whitespace-pre-line">
                            {q.caseContext}
                          </div>
                        )}

                        <p className="text-sm sm:text-base font-medium text-ink leading-relaxed whitespace-pre-line break-words">
                          {q.questionText}
                        </p>

                        {q.format === 'MCQ' && q.options?.length > 0 && (
                          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                            {q.options.map((opt) => {
                              const isCorrectOpt = opt.id === q.correctAnswer;
                              const isStudentChoice =
                                isAnswered &&
                                resp.submittedAnswer?.toUpperCase() === opt.id;
                              return (
                                <li
                                  key={opt.id}
                                  className={`px-3 py-2.5 rounded-lg border break-words ${
                                    isCorrectOpt
                                      ? 'bg-sage border-border-sage font-semibold text-ink'
                                      : isStudentChoice
                                        ? 'bg-coral-soft border-coral/30 text-coral'
                                        : 'bg-canvas border-border text-ink-muted'
                                  }`}
                                >
                                  <span className="font-semibold">{opt.id}.</span>{' '}
                                  {opt.text}
                                </li>
                              );
                            })}
                          </ul>
                        )}

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
                          <div className="p-3.5 rounded-lg bg-surface-subtle border border-border space-y-1 min-w-0">
                            <p className="text-xs font-semibold text-ink-muted">
                              Your Submitted Answer
                            </p>
                            <p className="text-sm text-ink whitespace-pre-line break-words leading-relaxed">
                              {isAnswered
                                ? resp.submittedAnswer
                                : 'No answer submitted.'}
                            </p>
                          </div>

                          <div className="p-3.5 rounded-lg bg-sage/60 border border-border-sage space-y-1 min-w-0">
                            <p className="text-xs font-semibold text-forest-ink">
                              Correct Answer
                            </p>
                            <p className="text-sm text-ink whitespace-pre-line break-words leading-relaxed">
                              {q.format === 'MCQ' && correctOptText
                                ? `${q.correctAnswer}. ${correctOptText}`
                                : q.correctAnswer}
                            </p>
                          </div>
                        </div>

                        {isAnswered && (
                          <div className="space-y-3">
                            {resp.feedback && (
                              <p className="text-xs sm:text-sm text-ink leading-relaxed break-words">
                                <span className="font-semibold">Feedback:</span>{' '}
                                {resp.feedback}
                              </p>
                            )}

                            {(resp.whatWasRight || resp.whatNeedsCorrection) && (
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                                {resp.whatWasRight && (
                                  <div className="p-3 rounded-lg bg-surface-subtle border border-border space-y-1 min-w-0">
                                    <p className="font-semibold text-forest-ink">
                                      What you got right
                                    </p>
                                    <p className="text-ink-muted leading-relaxed break-words">
                                      {resp.whatWasRight}
                                    </p>
                                  </div>
                                )}
                                {resp.whatNeedsCorrection && (
                                  <div className="p-3 rounded-lg bg-surface-subtle border border-border space-y-1 min-w-0">
                                    <p className="font-semibold text-amber">
                                      What needs correction
                                    </p>
                                    <p className="text-ink-muted leading-relaxed break-words">
                                      {resp.whatNeedsCorrection}
                                    </p>
                                  </div>
                                )}
                              </div>
                            )}

                            {resp.identifiedMistakeCategory &&
                              resp.identifiedMistakeCategory !== 'None' && (
                                <div className="flex flex-wrap items-center gap-2 text-xs">
                                  <span className="text-ink-muted">Mistake category:</span>
                                  <MistakeCategoryLabel
                                    category={resp.identifiedMistakeCategory}
                                  />
                                </div>
                              )}
                          </div>
                        )}

                        {((q.solutionSteps && q.solutionSteps.length > 0) ||
                          q.explanation ||
                          (q.format !== 'MCQ' && q.markingRubric?.length > 0)) && (
                          <div className="pt-3 border-t border-border space-y-2.5">
                            {q.solutionSteps?.length > 0 && (
                              <div className="space-y-1.5">
                                <p className="text-xs font-semibold text-ink">
                                  Worked Solution
                                </p>
                                <ol className="list-decimal list-inside space-y-1 text-xs sm:text-sm text-ink-muted leading-relaxed break-words">
                                  {q.solutionSteps.map((step, sIdx) => (
                                    <li key={sIdx} className="break-words">
                                      {step}
                                    </li>
                                  ))}
                                </ol>
                              </div>
                            )}

                            {q.explanation && (
                              <p className="text-xs sm:text-sm text-ink leading-relaxed break-words">
                                <span className="font-semibold">Marking Explanation:</span>{' '}
                                {q.explanation}
                              </p>
                            )}

                            {q.format !== 'MCQ' && q.markingRubric?.length > 0 && (
                              <div className="pt-2 border-t border-border space-y-1.5">
                                <p className="text-xs font-semibold text-ink-muted">
                                  CBSE Marking Rubric
                                </p>
                                <ul className="space-y-1 text-xs text-ink-muted">
                                  {q.markingRubric.map((r, rIdx) => (
                                    <li
                                      key={rIdx}
                                      className="flex items-baseline justify-between gap-3"
                                    >
                                      <span className="break-words min-w-0">
                                        {r.criterion}
                                      </span>
                                      <span className="font-semibold text-ink tabular-nums shrink-0">
                                        {r.marks} {r.marks === 1 ? 'mark' : 'marks'}
                                      </span>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </div>
    );
  }

  // ACTIVE IN-PROGRESS PRACTICE EXPERIENCE (One Question at a Time)
  const progressPercent =
    metrics.totalQuestions > 0
      ? Math.round((metrics.answeredCount / metrics.totalQuestions) * 100)
      : 0;
  const allAnswered =
    metrics.totalQuestions > 0 && metrics.answeredCount === metrics.totalQuestions;

  return (
    <div className="space-y-5 sm:space-y-6 max-w-3xl mx-auto min-w-0">
      {/* Top Bar */}
      <header className="space-y-4 border-b border-border pb-4 sm:pb-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/app/practice"
            className="inline-flex items-center gap-1.5 min-h-[36px] text-xs font-medium text-ink-muted hover:text-ink"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Back to Smart Practice</span>
          </Link>

          <button
            type="button"
            onClick={() => {
              if (metrics.unansweredCount === 0) {
                handleCompleteSession();
              } else {
                setShowEndConfirm(true);
              }
            }}
            className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-lg border border-border bg-surface hover:bg-surface-subtle text-xs font-semibold text-ink transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>
              {allAnswered ? 'Complete & View Summary' : 'End / Pause Session'}
            </span>
          </button>
        </div>

        <div className="space-y-2.5">
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
            <div className="min-w-0 space-y-0.5">
              <h1 className="font-display text-xl sm:text-2xl font-bold text-ink break-words">
                {session.subject} · {session.personalizationLabel || 'Smart Practice'}
              </h1>
              <p className="text-xs text-ink-muted leading-relaxed break-words">
                {(session.chapters || []).join(' · ')}
              </p>
            </div>

            <div className="sm:text-right tabular-nums shrink-0 flex sm:block items-baseline justify-between gap-3 pt-1 sm:pt-0">
              <p className="text-sm font-semibold text-ink">
                Question {currentIndex + 1} of {metrics.totalQuestions}
              </p>
              <p className="text-xs text-ink-muted">
                {metrics.answeredCount} / {metrics.totalQuestions} answered ·{' '}
                {metrics.marksAwarded} / {metrics.totalMaxMarks} marks
              </p>
            </div>
          </div>

          <div className="h-2 w-full rounded-full bg-surface-subtle overflow-hidden">
            <div
              className="h-full rounded-full bg-forest transition-all"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* Question Stepper Strip */}
        <div
          role="navigation"
          aria-label="Question navigation"
          className="flex flex-wrap items-center gap-2"
        >
          {questions.map((q, idx) => {
            const resp = responses[q.id];
            const isActive = idx === currentIndex;
            const answered = Boolean(resp?.evaluated);
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => {
                  setCurrentIndex(idx);
                  setActionError('');
                  setSaveStatusNote('');
                }}
                aria-label={`Question ${idx + 1}${answered ? ', answered' : ''}`}
                className={`min-w-[40px] h-10 px-2.5 rounded-lg border text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-forest text-on-forest border-forest'
                    : answered
                      ? 'bg-sage text-forest-ink border-border-sage'
                      : 'bg-surface text-ink-muted border-border hover:text-ink'
                }`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>
      </header>

      {/* Incomplete Session Confirmation Panel */}
      {showEndConfirm && (
        <section
          role="dialog"
          aria-label="End incomplete practice session"
          className="bg-surface border border-border rounded-[12px] p-4 sm:p-5 space-y-4 shadow-xs"
        >
          <div className="flex items-start gap-3">
            <Clock className="w-5 h-5 text-amber shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1 min-w-0">
              <h2 className="font-display text-base font-semibold text-ink">
                Leave or finish this incomplete session?
              </h2>
              <p className="text-xs text-ink-muted leading-relaxed tabular-nums">
                You still have {metrics.unansweredCount} unanswered{' '}
                {metrics.unansweredCount === 1 ? 'question' : 'questions'}. Your{' '}
                {metrics.answeredCount} submitted{' '}
                {metrics.answeredCount === 1 ? 'answer is' : 'answers are'} already
                saved—you can pause and resume later, or mark the session completed now.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowEndConfirm(false)}
              className="min-h-[40px] px-3.5 py-1.5 rounded-lg border border-border bg-surface-subtle text-xs font-semibold text-ink cursor-pointer"
            >
              Keep Practicing
            </button>
            <button
              type="button"
              onClick={() => navigate('/app/practice')}
              className="min-h-[40px] px-3.5 py-1.5 rounded-lg bg-sage hover:bg-sage-strong border border-border-sage text-xs font-semibold text-forest-ink cursor-pointer"
            >
              Save & Pause for Later
            </button>
            <button
              type="button"
              disabled={completingSession}
              onClick={handleCompleteSession}
              className="min-h-[40px] px-3.5 py-1.5 rounded-lg bg-forest hover:bg-forest-hover text-on-forest text-xs font-semibold cursor-pointer disabled:opacity-60"
            >
              {completingSession ? 'Completing...' : 'End & Mark Completed'}
            </button>
          </div>
        </section>
      )}

      {/* Active Question Card */}
      {currentQuestion && (
        <section className="bg-surface border border-border rounded-[12px] p-4 sm:p-6 space-y-5 min-w-0">
          {/* Unboxed Question Metadata */}
          <div className="space-y-1.5 border-b border-border pb-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs text-ink-muted">
              <span className="break-words min-w-0">
                {currentQuestion.format} · {currentQuestion.difficulty} ·{' '}
                {currentQuestion.chapter}
              </span>
              <span className="font-semibold text-ink tabular-nums shrink-0">
                {currentQuestion.maxMarks}{' '}
                {currentQuestion.maxMarks === 1 ? 'mark' : 'marks'}
              </span>
            </div>
            {currentQuestion.learningObjective && (
              <p className="text-xs text-ink-subtle leading-relaxed break-words">
                Focus: {currentQuestion.learningObjective}
              </p>
            )}
          </div>

          {currentQuestion.caseContext && (
            <div className="p-3.5 sm:p-4 rounded-lg bg-surface-subtle border border-border space-y-1.5">
              <p className="text-xs font-semibold text-ink-muted">
                Case / Source Context
              </p>
              <p className="text-sm text-ink leading-relaxed whitespace-pre-line break-words">
                {currentQuestion.caseContext}
              </p>
            </div>
          )}

          <div className="space-y-4">
            <h2 className="text-base sm:text-lg font-semibold text-ink leading-relaxed whitespace-pre-line break-words">
              {currentQuestion.questionText}
            </h2>

            {/* Format-specific Answer Input */}
            <form onSubmit={handleSubmitCurrentAnswer} className="space-y-4">
              {currentQuestion.format === 'MCQ' ? (
                <div
                  role="radiogroup"
                  aria-label="Multiple choice options"
                  className="space-y-2.5"
                >
                  {(currentQuestion.options || []).map((opt) => {
                    const activeValue = currentResponse?.evaluated
                      ? currentResponse.submittedAnswer
                      : currentDraft;
                    const isSelected =
                      String(activeValue || '').toUpperCase() === opt.id;
                    const isCorrectOpt =
                      currentResponse?.evaluated &&
                      opt.id === currentQuestion.correctAnswer;

                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        disabled={Boolean(currentResponse?.evaluated) || submittingAnswer}
                        onClick={() => setDraftForCurrent(opt.id)}
                        className={`w-full text-left flex items-start gap-3 min-h-[48px] px-3.5 sm:px-4 py-3 rounded-lg border text-sm transition-colors ${
                          currentResponse?.evaluated
                            ? isCorrectOpt
                              ? 'bg-sage border-border-sage text-ink font-medium'
                              : isSelected
                                ? 'bg-coral-soft border-coral/30 text-coral'
                                : 'bg-canvas border-border text-ink-muted'
                            : isSelected
                              ? 'bg-sage border-forest text-ink font-medium cursor-pointer'
                              : 'bg-canvas border-border text-ink hover:bg-surface-subtle cursor-pointer'
                        }`}
                      >
                        <span
                          className={`inline-flex items-center justify-center w-6 h-6 rounded-md text-xs font-bold shrink-0 mt-0.5 ${
                            isSelected
                              ? 'bg-forest text-on-forest'
                              : 'bg-surface-subtle text-ink-muted'
                          }`}
                        >
                          {opt.id}
                        </span>
                        <span className="leading-relaxed break-words min-w-0">
                          {opt.text}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : currentQuestion.format === 'Numerical' ? (
                <div className="space-y-2">
                  <label
                    htmlFor="numerical-answer"
                    className="block text-xs font-medium text-ink-muted leading-relaxed"
                  >
                    Enter your numerical answer (include units if asked; equivalent decimals or fractions are accepted)
                  </label>
                  <input
                    id="numerical-answer"
                    type="text"
                    disabled={Boolean(currentResponse?.evaluated) || submittingAnswer}
                    value={
                      currentResponse?.evaluated
                        ? currentResponse.submittedAnswer
                        : currentDraft
                    }
                    onChange={(e) => setDraftForCurrent(e.target.value)}
                    placeholder="e.g., 4.5 cm or -3/4"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-border bg-canvas text-sm text-ink placeholder:text-ink-subtle tabular-nums focus:border-forest focus:outline-none disabled:opacity-80"
                  />
                </div>
              ) : (
                <div className="space-y-2">
                  <label
                    htmlFor="subjective-answer"
                    className="block text-xs font-medium text-ink-muted leading-relaxed"
                  >
                    Write your complete step-by-step response ({currentQuestion.maxMarks}{' '}
                    {currentQuestion.maxMarks === 1 ? 'mark' : 'marks'})
                  </label>
                  <textarea
                    id="subjective-answer"
                    rows={currentQuestion.format === 'Short Answer' ? 4 : 6}
                    disabled={Boolean(currentResponse?.evaluated) || submittingAnswer}
                    value={
                      currentResponse?.evaluated
                        ? currentResponse.submittedAnswer
                        : currentDraft
                    }
                    onChange={(e) => setDraftForCurrent(e.target.value)}
                    placeholder="State the relevant law/formula, show key steps or reasoning clearly, and state your final conclusion..."
                    className="w-full px-3.5 py-2.5 rounded-lg border border-border bg-canvas text-sm text-ink placeholder:text-ink-subtle leading-relaxed focus:border-forest focus:outline-none disabled:opacity-80"
                  />
                </div>
              )}

              {actionError && (
                <div
                  role="alert"
                  className="p-3.5 rounded-lg bg-coral-soft border border-coral/30 text-xs text-coral font-medium space-y-2"
                >
                  <div className="flex items-start gap-2">
                    <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                    <span className="break-words min-w-0">{actionError}</span>
                  </div>
                  {pendingSaveRetry && (
                    <button
                      type="button"
                      disabled={submittingAnswer}
                      onClick={handleRetrySave}
                      className="px-3 py-1.5 rounded-md bg-surface border border-border text-ink font-semibold cursor-pointer"
                    >
                      Retry Save Answer
                    </button>
                  )}
                </div>
              )}

              {saveStatusNote && !actionError && (
                <p className="text-xs text-forest-ink font-medium">{saveStatusNote}</p>
              )}

              {!currentResponse?.evaluated && (
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={submittingAnswer || !String(currentDraft || '').trim()}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2 rounded-lg bg-forest hover:bg-forest-hover text-on-forest text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <span>
                      {submittingAnswer ? 'Evaluating Answer...' : 'Submit Answer'}
                    </span>
                  </button>
                </div>
              )}
            </form>
          </div>

          {/* Post-Submission Evaluation & Worked Solution (Hidden until submitted!) */}
          {currentResponse?.evaluated && (
            <div className="pt-5 border-t border-border space-y-5">
              <div className="p-4 rounded-xl bg-sage/70 border border-border-sage space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <OutcomeStatus
                    outcome={currentResponse.outcome}
                    marksAwarded={currentResponse.marksAwarded}
                    maxMarks={currentQuestion.maxMarks}
                  />
                  {currentResponse.identifiedMistakeCategory &&
                    currentResponse.identifiedMistakeCategory !== 'None' && (
                      <MistakeCategoryLabel
                        category={currentResponse.identifiedMistakeCategory}
                      />
                    )}
                </div>

                <p className="text-sm text-ink leading-relaxed break-words">
                  {currentResponse.feedback}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 text-xs">
                  <div className="p-3 rounded-lg bg-surface border border-border space-y-1 min-w-0">
                    <p className="font-semibold text-forest-ink">What you got right</p>
                    <p className="text-ink-muted leading-relaxed break-words">
                      {currentResponse.whatWasRight}
                    </p>
                  </div>
                  <div className="p-3 rounded-lg bg-surface border border-border space-y-1 min-w-0">
                    <p className="font-semibold text-amber">What needs correction</p>
                    <p className="text-ink-muted leading-relaxed break-words">
                      {currentResponse.whatNeedsCorrection}
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-3.5">
                <div className="p-3.5 sm:p-4 rounded-lg bg-surface-subtle border border-border space-y-1">
                  <p className="text-xs font-semibold text-ink-muted">Correct Answer</p>
                  <p className="text-sm font-semibold text-ink whitespace-pre-line break-words">
                    {currentQuestion.format === 'MCQ'
                      ? `${currentQuestion.correctAnswer}. ${
                          (currentQuestion.options || []).find(
                            (o) => o.id === currentQuestion.correctAnswer
                          )?.text || ''
                        }`
                      : currentQuestion.correctAnswer}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-ink">
                    Step-by-Step Solution
                  </p>
                  <ol className="list-decimal list-inside space-y-1.5 text-sm text-ink-muted leading-relaxed break-words">
                    {(currentQuestion.solutionSteps || []).map((step, sIdx) => (
                      <li key={sIdx} className="break-words">
                        {step}
                      </li>
                    ))}
                  </ol>
                </div>

                <p className="text-xs sm:text-sm text-ink leading-relaxed break-words">
                  <span className="font-semibold">Explanation:</span>{' '}
                  {currentQuestion.explanation}
                </p>

                {currentQuestion.format !== 'MCQ' &&
                  currentQuestion.markingRubric?.length > 0 && (
                    <div className="pt-2 border-t border-border space-y-1.5">
                      <p className="text-xs font-semibold text-ink-muted">
                        CBSE Marking Rubric
                      </p>
                      <ul className="space-y-1 text-xs text-ink-muted">
                        {currentQuestion.markingRubric.map((r, rIdx) => (
                          <li
                            key={rIdx}
                            className="flex items-baseline justify-between gap-4"
                          >
                            <span className="break-words min-w-0">{r.criterion}</span>
                            <span className="font-semibold text-ink tabular-nums shrink-0">
                              {r.marks} {r.marks === 1 ? 'mark' : 'marks'}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
              </div>
            </div>
          )}

          {/* Previous / Next Navigation Footer */}
          <div className="pt-4 border-t border-border flex items-center justify-between gap-3">
            <button
              type="button"
              disabled={currentIndex === 0}
              onClick={() => {
                setCurrentIndex((i) => Math.max(0, i - 1));
                setActionError('');
                setSaveStatusNote('');
              }}
              className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-lg border border-border bg-surface-subtle hover:bg-sage text-xs font-semibold text-ink transition-colors cursor-pointer disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              <span>Previous</span>
            </button>

            {currentIndex < questions.length - 1 ? (
              <button
                type="button"
                onClick={() => {
                  setCurrentIndex((i) => Math.min(questions.length - 1, i + 1));
                  setActionError('');
                  setSaveStatusNote('');
                }}
                className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-lg border border-border bg-surface-subtle hover:bg-sage text-xs font-semibold text-ink transition-colors cursor-pointer"
              >
                <span>Next</span>
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                disabled={completingSession}
                onClick={() => {
                  if (metrics.unansweredCount === 0) {
                    handleCompleteSession();
                  } else {
                    setShowEndConfirm(true);
                  }
                }}
                className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-lg bg-forest hover:bg-forest-hover text-on-forest text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
              >
                <span>
                  {completingSession
                    ? 'Completing...'
                    : allAnswered
                      ? 'Complete & View Summary'
                      : 'Finish Session'}
                </span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
