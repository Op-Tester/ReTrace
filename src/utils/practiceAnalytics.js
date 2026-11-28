import { MISTAKE_CATEGORIES } from '../data/sampleTests';
import { collapseWhitespace } from './chapterUtils';

export const PRACTICE_QUESTION_FORMATS = [
  'MCQ',
  'Numerical',
  'Short Answer',
  'Long Answer/Derivation',
  'Case-Based',
];

export const PRACTICE_DIFFICULTIES = ['Foundational', 'Standard', 'Challenge'];

export const MIN_PRACTICE_QUESTION_COUNT = 1;
export const MAX_PRACTICE_QUESTION_COUNT = 20;

export function validatePracticeQuestionCount(raw) {
  if (raw === null || raw === undefined) {
    return {
      valid: false,
      value: null,
      error: `Enter a whole number between ${MIN_PRACTICE_QUESTION_COUNT} and ${MAX_PRACTICE_QUESTION_COUNT}.`,
    };
  }

  if (typeof raw === 'number') {
    if (
      !Number.isInteger(raw) ||
      raw < MIN_PRACTICE_QUESTION_COUNT ||
      raw > MAX_PRACTICE_QUESTION_COUNT
    ) {
      return {
        valid: false,
        value: null,
        error: `Enter a whole number from ${MIN_PRACTICE_QUESTION_COUNT} to ${MAX_PRACTICE_QUESTION_COUNT}.`,
      };
    }
    return { valid: true, value: raw, error: '' };
  }

  const trimmed = String(raw).trim();
  if (!trimmed) {
    return {
      valid: false,
      value: null,
      error: `Enter a whole number between ${MIN_PRACTICE_QUESTION_COUNT} and ${MAX_PRACTICE_QUESTION_COUNT}.`,
    };
  }

  if (/^-/.test(trimmed)) {
    return {
      valid: false,
      value: null,
      error: `Number of questions must be at least ${MIN_PRACTICE_QUESTION_COUNT}.`,
    };
  }

  if (!/^\d+$/.test(trimmed)) {
    return {
      valid: false,
      value: null,
      error: `Enter a whole number from ${MIN_PRACTICE_QUESTION_COUNT} to ${MAX_PRACTICE_QUESTION_COUNT} (decimals and symbols are not allowed).`,
    };
  }

  const parsed = Number.parseInt(trimmed, 10);
  if (parsed < MIN_PRACTICE_QUESTION_COUNT) {
    return {
      valid: false,
      value: null,
      error: `Enter at least ${MIN_PRACTICE_QUESTION_COUNT} question.`,
    };
  }
  if (parsed > MAX_PRACTICE_QUESTION_COUNT) {
    return {
      valid: false,
      value: null,
      error: `Maximum ${MAX_PRACTICE_QUESTION_COUNT} questions allowed per session.`,
    };
  }

  return { valid: true, value: parsed, error: '' };
}

export function normalizeQuestionFormat(rawFormat) {
  const cleaned = collapseWhitespace(rawFormat);
  if (!cleaned) return 'Short Answer';
  const lower = cleaned.toLowerCase();

  if (lower === 'mcq' || lower.includes('multiple choice')) return 'MCQ';
  if (lower.includes('numerical') || lower.includes('numeric')) return 'Numerical';
  if (lower.includes('case')) return 'Case-Based';
  if (lower.includes('long') || lower.includes('derivation')) {
    return 'Long Answer/Derivation';
  }
  if (lower.includes('short')) return 'Short Answer';

  const exact = PRACTICE_QUESTION_FORMATS.find(
    (fmt) => fmt.toLowerCase() === lower
  );
  return exact || 'Short Answer';
}

/**
 * Returns CBSE-appropriate question formats for the selected subject.
 * Subjects like English, History, Political Science, etc. skip Numerical format.
 */
export function getAllowedFormatsForSubject(subject) {
  const lower = collapseWhitespace(subject).toLowerCase();
  const nonNumericalKeywords = [
    'english',
    'hindi',
    'sanskrit',
    'french',
    'german',
    'history',
    'political science',
    'sociology',
    'legal studies',
    'fine arts',
    'painting',
    'home science',
    'yoga',
  ];

  if (nonNumericalKeywords.some((kw) => lower.includes(kw))) {
    return ['MCQ', 'Short Answer', 'Long Answer/Derivation', 'Case-Based'];
  }
  return [...PRACTICE_QUESTION_FORMATS];
}

function parseNumericToken(raw) {
  if (raw === null || raw === undefined) return null;
  let str = String(raw).trim();
  if (!str) return null;

  // Normalize unicode minus and multiplication symbols
  str = str
    .replace(/−/g, '-')
    .replace(/×/g, '*')
    .replace(/,/g, '');

  // Handle scientific notation like "1.5 * 10^-3" or "1.5 x 10^-3" or "1.5e-3"
  const sciCaretMatch = str.match(
    /^([+-]?\d+(?:\.\d+)?)\s*(?:\*|x|X)\s*10\^?\(?\s*([+-]?\d+)\s*\)?(?:\s+.*)?$/
  );
  if (sciCaretMatch) {
    const base = Number(sciCaretMatch[1]);
    const exp = Number(sciCaretMatch[2]);
    if (Number.isFinite(base) && Number.isFinite(exp)) {
      return base * Math.pow(10, exp);
    }
  }

  // Handle simple fraction like "-3/4" or "3 / 4" with optional trailing unit
  const fractionMatch = str.match(
    /^([+-]?\d+(?:\.\d+)?)\s*\/\s*([+-]?\d+(?:\.\d+)?)(?:\s*[a-zA-Z°Ωµ/%^0-9-]+)?$/
  );
  if (fractionMatch) {
    const num = Number(fractionMatch[1]);
    const den = Number(fractionMatch[2]);
    if (Number.isFinite(num) && Number.isFinite(den) && den !== 0) {
      return num / den;
    }
  }

  // Handle leading number (including standard e-notation) followed by optional unit text
  const leadMatch = str.match(
    /^([+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)(?:\s*%|\s*[a-zA-Z°Ωµ/^0-9.-]*)?$/
  );
  if (leadMatch) {
    const val = Number(leadMatch[1]);
    if (Number.isFinite(val)) return val;
  }

  return null;
}

function extractUnitText(raw) {
  const str = String(raw || '').trim();
  if (!str) return '';
  const withoutNum = str
    .replace(/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/, '')
    .replace(/^(?:\s*(?:\*|x|X|×)\s*10\^?\(?\s*[+-]?\d+\s*\)?)/, '')
    .replace(/^(?:\s*\/\s*[+-]?\d+(?:\.\d+)?)/, '')
    .trim();
  return withoutNum.toLowerCase();
}

/**
 * Deterministic numerical equivalence & rounding check.
 * Returns { status: 'matched' | 'sign_slip' | 'mismatch' | 'ambiguous', numericValue }
 */
export function evaluateNumericalDeterministically(studentInput, question) {
  const expectedRaw =
    question?.numericAnswerValue && String(question.numericAnswerValue).trim()
      ? question.numericAnswerValue
      : question?.correctAnswer;

  const expectedVal = parseNumericToken(expectedRaw);
  const studentVal = parseNumericToken(studentInput);

  if (expectedVal === null || studentVal === null) {
    return { status: 'ambiguous' };
  }

  // If the student entered explicit units that differ from expected unit (e.g., cm vs m),
  // defer to Gemini so unit conversion equivalence (450 cm == 4.5 m) is evaluated fairly.
  const expectedUnit = extractUnitText(question?.numericUnit || question?.correctAnswer);
  const studentUnit = extractUnitText(studentInput);
  if (
    studentUnit &&
    expectedUnit &&
    studentUnit !== expectedUnit &&
    !studentUnit.startsWith(expectedUnit) &&
    !expectedUnit.startsWith(studentUnit)
  ) {
    return { status: 'ambiguous' };
  }

  const tolerance = Math.max(0.015, Math.abs(expectedVal) * 0.02);
  const diff = Math.abs(studentVal - expectedVal);

  if (diff <= tolerance) {
    return {
      status: 'matched',
      studentVal,
      expectedVal,
    };
  }

  // Check sign slip (e.g., -4.5 instead of +4.5)
  if (expectedVal !== 0 && Math.abs(studentVal + expectedVal) <= tolerance) {
    return {
      status: 'sign_slip',
      studentVal,
      expectedVal,
    };
  }

  return {
    status: 'mismatch',
    studentVal,
    expectedVal,
  };
}

export function formatPracticeDate(isoOrTimestamp) {
  if (!isoOrTimestamp) return 'Recently';
  let dateObj = null;
  if (typeof isoOrTimestamp?.toDate === 'function') {
    dateObj = isoOrTimestamp.toDate();
  } else if (typeof isoOrTimestamp === 'string') {
    dateObj = new Date(isoOrTimestamp);
  } else if (isoOrTimestamp instanceof Date) {
    dateObj = isoOrTimestamp;
  }

  if (!dateObj || Number.isNaN(dateObj.getTime())) return 'Recently';
  return dateObj.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function computeSessionSummaryMetrics(questions = [], responses = {}) {
  const totalQuestions = Array.isArray(questions) ? questions.length : 0;
  const totalMaxMarks = questions.reduce(
    (sum, q) => sum + Number(q?.maxMarks || 0),
    0
  );

  let answeredCount = 0;
  let marksAwarded = 0;
  let attemptedMaxMarks = 0;

  for (const q of questions) {
    const resp = responses?.[q.id];
    if (resp && resp.evaluated) {
      answeredCount += 1;
      marksAwarded += Number(resp.marksAwarded || 0);
      attemptedMaxMarks += Number(q.maxMarks || 0);
    }
  }

  const unansweredCount = Math.max(0, totalQuestions - answeredCount);
  const roundedAwarded = Math.round(marksAwarded * 10) / 10;
  const roundedTotalMax = Math.round(totalMaxMarks * 10) / 10;
  const roundedAttemptedMax = Math.round(attemptedMaxMarks * 10) / 10;

  // Accuracy is computed strictly from evaluated answers (never fabricated when 0 answered)
  const accuracy =
    roundedAttemptedMax > 0
      ? Math.round((roundedAwarded / roundedAttemptedMax) * 1000) / 10
      : null;

  return {
    totalQuestions,
    answeredCount,
    unansweredCount,
    marksAwarded: roundedAwarded,
    totalMaxMarks: roundedTotalMax,
    attemptedMaxMarks: roundedAttemptedMax,
    accuracy,
  };
}

/**
 * Computes Practice History & Performance Analytics strictly from actual saved practice sessions.
 * Never fabricates statistics or percentages when there is insufficient evidence.
 */
export function computePracticeAnalytics(sessions = []) {
  const safeSessions = Array.isArray(sessions) ? sessions : [];

  const subjectMap = new Map();
  const chapterMap = new Map();
  const formatMap = new Map();
  const mistakeCategoryMap = new Map();
  const chapterTimelineMap = new Map();

  let totalQuestionsAttempted = 0;
  let totalQuestionsGenerated = 0;
  let totalMarksAwarded = 0;
  let totalAttemptedMaxMarks = 0;
  let completedSessionsCount = 0;
  let inProgressSessionsCount = 0;
  let totalMistakeTagsCount = 0;

  // Sort chronological (oldest -> newest) for attempt-over-attempt progression
  const chronological = [...safeSessions].sort((a, b) =>
    String(a.startedAtIso || '').localeCompare(String(b.startedAtIso || ''))
  );

  for (const session of chronological) {
    if (session.status === 'completed') {
      completedSessionsCount += 1;
    } else {
      inProgressSessionsCount += 1;
    }

    const questions = Array.isArray(session.questions) ? session.questions : [];
    const responses = session.responses || {};
    totalQuestionsGenerated += questions.length;

    const sessionSubject = collapseWhitespace(session.subject) || 'General';
    const sessionChapterMarks = new Map();

    let sessionAttempted = 0;
    let sessionMarks = 0;
    let sessionAttemptedMax = 0;

    for (const q of questions) {
      const resp = responses[q.id];
      if (!resp || !resp.evaluated) continue;

      const qSubject = collapseWhitespace(q.subject || sessionSubject);
      const qChapter = collapseWhitespace(q.chapter || 'General');
      const qFormat = normalizeQuestionFormat(q.format);
      const maxM = Number(q.maxMarks || 0);
      const gotM = Math.max(0, Math.min(maxM, Number(resp.marksAwarded || 0)));

      sessionAttempted += 1;
      sessionMarks += gotM;
      sessionAttemptedMax += maxM;

      totalQuestionsAttempted += 1;
      totalMarksAwarded += gotM;
      totalAttemptedMaxMarks += maxM;

      // Subject aggregation
      const subjKey = qSubject.toLowerCase();
      if (!subjectMap.has(subjKey)) {
        subjectMap.set(subjKey, {
          subject: qSubject,
          sessionIds: new Set(),
          questionsAttempted: 0,
          marksAwarded: 0,
          maxMarks: 0,
        });
      }
      const sEntry = subjectMap.get(subjKey);
      sEntry.sessionIds.add(session.id);
      sEntry.questionsAttempted += 1;
      sEntry.marksAwarded += gotM;
      sEntry.maxMarks += maxM;

      // Chapter aggregation
      const chapKey = `${subjKey}::${qChapter.toLowerCase()}`;
      if (!chapterMap.has(chapKey)) {
        chapterMap.set(chapKey, {
          subject: qSubject,
          chapter: qChapter,
          sessionIds: new Set(),
          questionsAttempted: 0,
          marksAwarded: 0,
          maxMarks: 0,
        });
      }
      const cEntry = chapterMap.get(chapKey);
      cEntry.sessionIds.add(session.id);
      cEntry.questionsAttempted += 1;
      cEntry.marksAwarded += gotM;
      cEntry.maxMarks += maxM;

      // Per-session chapter tally for trend comparison
      if (!sessionChapterMarks.has(chapKey)) {
        sessionChapterMarks.set(chapKey, {
          subject: qSubject,
          chapter: qChapter,
          questionsAttempted: 0,
          marksAwarded: 0,
          maxMarks: 0,
        });
      }
      const scEntry = sessionChapterMarks.get(chapKey);
      scEntry.questionsAttempted += 1;
      scEntry.marksAwarded += gotM;
      scEntry.maxMarks += maxM;

      // Format aggregation
      if (!formatMap.has(qFormat)) {
        formatMap.set(qFormat, {
          format: qFormat,
          questionsAttempted: 0,
          marksAwarded: 0,
          maxMarks: 0,
        });
      }
      const fEntry = formatMap.get(qFormat);
      fEntry.questionsAttempted += 1;
      fEntry.marksAwarded += gotM;
      fEntry.maxMarks += maxM;

      // Mistake category aggregation (only when marks were actually lost)
      const lostM = Math.max(0, maxM - gotM);
      const cat = resp.identifiedMistakeCategory;
      if (lostM > 0 && cat && MISTAKE_CATEGORIES.includes(cat)) {
        totalMistakeTagsCount += 1;
        if (!mistakeCategoryMap.has(cat)) {
          mistakeCategoryMap.set(cat, {
            category: cat,
            count: 0,
            marksLost: 0,
          });
        }
        const mEntry = mistakeCategoryMap.get(cat);
        mEntry.count += 1;
        mEntry.marksLost += lostM;
      }
    }

    if (sessionAttempted > 0) {
      for (const [chapKey, scEntry] of sessionChapterMarks.entries()) {
        if (!chapterTimelineMap.has(chapKey)) {
          chapterTimelineMap.set(chapKey, {
            subject: scEntry.subject,
            chapter: scEntry.chapter,
            attempts: [],
          });
        }
        const acc =
          scEntry.maxMarks > 0
            ? Math.round((scEntry.marksAwarded / scEntry.maxMarks) * 1000) / 10
            : 0;
        chapterTimelineMap.get(chapKey).attempts.push({
          sessionId: session.id,
          dateIso: session.startedAtIso || '',
          questionsAttempted: scEntry.questionsAttempted,
          marksAwarded: Math.round(scEntry.marksAwarded * 10) / 10,
          maxMarks: Math.round(scEntry.maxMarks * 10) / 10,
          accuracy: acc,
        });
      }
    }
  }

  const accuracyBySubject = Array.from(subjectMap.values())
    .map((item) => ({
      subject: item.subject,
      sessionsCount: item.sessionIds.size,
      questionsAttempted: item.questionsAttempted,
      marksAwarded: Math.round(item.marksAwarded * 10) / 10,
      maxMarks: Math.round(item.maxMarks * 10) / 10,
      accuracy:
        item.maxMarks > 0
          ? Math.round((item.marksAwarded / item.maxMarks) * 1000) / 10
          : null,
    }))
    .sort((a, b) => (a.accuracy ?? 0) - (b.accuracy ?? 0));

  const accuracyByChapter = Array.from(chapterMap.values())
    .map((item) => ({
      subject: item.subject,
      chapter: item.chapter,
      sessionsCount: item.sessionIds.size,
      questionsAttempted: item.questionsAttempted,
      marksAwarded: Math.round(item.marksAwarded * 10) / 10,
      maxMarks: Math.round(item.maxMarks * 10) / 10,
      accuracy:
        item.maxMarks > 0
          ? Math.round((item.marksAwarded / item.maxMarks) * 1000) / 10
          : null,
    }))
    .sort((a, b) => (a.accuracy ?? 0) - (b.accuracy ?? 0));

  const accuracyByFormat = Array.from(formatMap.values())
    .map((item) => ({
      format: item.format,
      questionsAttempted: item.questionsAttempted,
      marksAwarded: Math.round(item.marksAwarded * 10) / 10,
      maxMarks: Math.round(item.maxMarks * 10) / 10,
      accuracy:
        item.maxMarks > 0
          ? Math.round((item.marksAwarded / item.maxMarks) * 1000) / 10
          : null,
    }))
    .sort((a, b) => (a.accuracy ?? 0) - (b.accuracy ?? 0));

  const mistakeCategoryBreakdown = Array.from(mistakeCategoryMap.values())
    .map((item) => ({
      category: item.category,
      count: item.count,
      marksLost: Math.round(item.marksLost * 10) / 10,
      share:
        totalMistakeTagsCount > 0
          ? Math.round((item.count / totalMistakeTagsCount) * 100)
          : 0,
    }))
    .sort((a, b) => b.count - a.count || b.marksLost - a.marksLost);

  const chapterProgression = Array.from(chapterTimelineMap.values())
    .filter((entry) => entry.attempts.length >= 2)
    .map((entry) => {
      const first = entry.attempts[0];
      const latest = entry.attempts[entry.attempts.length - 1];
      const delta = Math.round((latest.accuracy - first.accuracy) * 10) / 10;
      let trend = 'Steady';
      if (delta >= 5) trend = 'Improved';
      else if (delta <= -5) trend = 'Declined';

      return {
        subject: entry.subject,
        chapter: entry.chapter,
        sessionsCount: entry.attempts.length,
        firstAccuracy: first.accuracy,
        latestAccuracy: latest.accuracy,
        delta,
        trend,
        attempts: entry.attempts,
      };
    })
    .sort((a, b) => b.delta - a.delta);

  const overallAccuracy =
    totalAttemptedMaxMarks > 0
      ? Math.round((totalMarksAwarded / totalAttemptedMaxMarks) * 1000) / 10
      : null;

  return {
    sessionsCount: safeSessions.length,
    completedSessionsCount,
    inProgressSessionsCount,
    totalQuestionsGenerated,
    totalQuestionsAttempted,
    totalMarksAwarded: Math.round(totalMarksAwarded * 10) / 10,
    totalAttemptedMaxMarks: Math.round(totalAttemptedMaxMarks * 10) / 10,
    overallAccuracy,
    hasEvaluatedEvidence: totalQuestionsAttempted > 0,
    accuracyBySubject,
    accuracyByChapter,
    accuracyByFormat,
    mistakeCategoryBreakdown,
    chapterProgression,
  };
}
