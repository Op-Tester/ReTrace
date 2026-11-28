import {
  collapseWhitespace,
  deduplicateChapters,
  normalizeChapterLabel,
} from '../utils/chapterUtils';

export const MISTAKE_CATEGORIES = [
  'Formula / Sign Slip',
  'Conceptual Gap',
  'Calculation Error',
  'Misread Question',
  'Time Pressure',
];

export const SUBJECT_OPTIONS = [
  'Physics',
  'Chemistry',
  'Mathematics',
  'Biology',
  'English',
  'Computer Science',
];

export const TEST_TYPES = [
  'Unit Test',
  'Chapter Quiz',
  'Half Yearly',
  'Pre-Board',
  'Full Syllabus Mock',
  'Coaching Assignment',
];

export const DEMO_STUDENT = {
  name: 'Aarav Sharma',
  grade: 'Class 12',
  stream: 'Science (PCM)',
  board: 'CBSE',
  target: 'Boards 2027 · Term Readiness',
};

export const INITIAL_SAMPLE_TESTS = [
  {
    id: 'phy-preboard-02',
    title: 'Pre-Board 2 — Electromagnetism & Optics',
    subject: 'Physics',
    type: 'Pre-Board',
    date: '2026-11-19',
    marksScored: 58,
    maxMarks: 70,
    durationMins: 180,
    chaptersTested: [
      'Current Electricity',
      'Electromagnetic Induction',
      'Alternating Current',
      'Ray Optics',
      'Wave Optics',
    ],
    mistakes: [
      {
        id: 'm-1',
        questionNo: 'Q14',
        chapter: 'Ray Optics',
        category: 'Formula / Sign Slip',
        questionFormat: 'Numerical',
        marksLost: 3,
        note: 'Applied positive focal length for a concave lens in the combined lens equation.',
      },
      {
        id: 'm-2',
        questionNo: 'Q19',
        chapter: 'Alternating Current',
        category: 'Formula / Sign Slip',
        questionFormat: 'Numerical',
        marksLost: 3,
        note: 'Swapped inductive and capacitive reactance order while computing phase angle.',
      },
      {
        id: 'm-3',
        questionNo: 'Q27',
        chapter: 'Electromagnetic Induction',
        category: 'Conceptual Gap',
        questionFormat: 'Short Answer',
        marksLost: 4,
        note: 'Misidentified direction of induced current when loop exits non-uniform field.',
      },
      {
        id: 'm-4',
        questionNo: 'Q31',
        chapter: 'Wave Optics',
        category: 'Calculation Error',
        questionFormat: 'Numerical',
        marksLost: 2,
        note: 'Dropped factor of 10^-2 while converting slit separation from mm to meters.',
      },
    ],
    takeaway:
      'Half of the lost marks came from Cartesian sign conventions and unit conversions rather than concept gaps. Run a 2-minute sign check before final substitution.',
  },
  {
    id: 'math-calc-unit',
    title: 'Unit Test 4 — Integrals & Differential Equations',
    subject: 'Mathematics',
    type: 'Unit Test',
    date: '2026-11-12',
    marksScored: 67,
    maxMarks: 80,
    durationMins: 180,
    chaptersTested: [
      'Indefinite Integrals',
      'Definite Integrals',
      'Application of Integrals',
      'Differential Equations',
    ],
    mistakes: [
      {
        id: 'm-5',
        questionNo: 'Q09',
        chapter: 'Definite Integrals',
        category: 'Formula / Sign Slip',
        questionFormat: 'Short Answer',
        marksLost: 4,
        note: 'Forgot to change upper and lower limits after substituting u = tan(x).',
      },
      {
        id: 'm-6',
        questionNo: 'Q21',
        chapter: 'Differential Equations',
        category: 'Calculation Error',
        questionFormat: 'Long Answer/Derivation',
        marksLost: 3,
        note: 'Sign error when integrating the integrating factor e^(-2 ln x).',
      },
      {
        id: 'm-7',
        questionNo: 'Q29',
        chapter: 'Application of Integrals',
        category: 'Time Pressure',
        questionFormat: 'Long Answer/Derivation',
        marksLost: 4,
        note: 'Left final area subtraction incomplete during the last 5 minutes.',
      },
      {
        id: 'm-8',
        questionNo: 'Q04',
        chapter: 'Indefinite Integrals',
        category: 'Misread Question',
        questionFormat: 'MCQ',
        marksLost: 2,
        note: 'Missed the constant condition f(0) = 1 asked in part (b).',
      },
    ],
    takeaway:
      'Substitution limit updates in Definite Integrals are a recurring leak. Write new limits immediately next to the substitution line.',
  },
  {
    id: 'chem-organic-mock',
    title: 'Chapter Quiz — Aldehydes, Ketones & Amines',
    subject: 'Chemistry',
    type: 'Chapter Quiz',
    date: '2026-11-05',
    marksScored: 31,
    maxMarks: 40,
    durationMins: 75,
    chaptersTested: ['Aldehydes & Ketones', 'Amines', 'Biomolecules'],
    mistakes: [
      {
        id: 'm-9',
        questionNo: 'Q06',
        chapter: 'Aldehydes & Ketones',
        category: 'Conceptual Gap',
        questionFormat: 'Short Answer',
        marksLost: 3,
        note: 'Confused cross-aldol major product under dilute NaOH heat condition.',
      },
      {
        id: 'm-10',
        questionNo: 'Q11',
        chapter: 'Amines',
        category: 'Conceptual Gap',
        questionFormat: 'MCQ',
        marksLost: 3,
        note: 'Reversed basicity order of secondary vs tertiary aliphatic amines in aqueous phase.',
      },
      {
        id: 'm-11',
        questionNo: 'Q15',
        chapter: 'Aldehydes & Ketones',
        category: 'Misread Question',
        questionFormat: 'Case-Based',
        marksLost: 3,
        note: 'Wrote Tollens test observation instead of distinguishing chemical equation.',
      },
    ],
    takeaway:
      'Aqueous basicity orders and cross-aldol conditions need side-by-side comparison before the next organic mock.',
  },
  {
    id: 'phy-electro-01',
    title: 'Unit Test 3 — Electrostatics, Current & Optics',
    subject: 'Physics',
    type: 'Unit Test',
    date: '2026-10-24',
    marksScored: 40,
    maxMarks: 50,
    durationMins: 90,
    chaptersTested: [
      'Electrostatics',
      'Capacitors',
      'Current Electricity',
      'Ray Optics',
    ],
    mistakes: [
      {
        id: 'm-12',
        questionNo: 'Q08',
        chapter: 'Capacitors',
        category: 'Formula / Sign Slip',
        questionFormat: 'Numerical',
        marksLost: 3,
        note: 'Used C = C1 + C2 for series capacitor network instead of reciprocal sum.',
      },
      {
        id: 'm-13',
        questionNo: 'Q14',
        chapter: 'Current Electricity',
        category: 'Calculation Error',
        questionFormat: 'Numerical',
        marksLost: 4,
        note: 'Arithmetic slip solving two simultaneous Kirchhoff loop equations.',
      },
      {
        id: 'm-14',
        questionNo: 'Q18',
        chapter: 'Ray Optics',
        category: 'Formula / Sign Slip',
        questionFormat: 'Numerical',
        marksLost: 3,
        note: 'Missed negative sign for real image distance in mirror magnification.',
      },
    ],
    takeaway:
      'Substitute loop current values back into one Kirchhoff equation to verify signs before moving on.',
  },
  {
    id: 'math-vectors-01',
    title: 'Chapter Quiz — Vectors & 3D Geometry',
    subject: 'Mathematics',
    type: 'Chapter Quiz',
    date: '2026-10-16',
    marksScored: 34,
    maxMarks: 40,
    durationMins: 60,
    chaptersTested: ['Vector Algebra', '3D Lines & Planes'],
    mistakes: [
      {
        id: 'm-15',
        questionNo: 'Q07',
        chapter: '3D Lines & Planes',
        category: 'Formula / Sign Slip',
        questionFormat: 'Short Answer',
        marksLost: 4,
        note: 'Used vector dot product instead of cross product denominator in shortest distance.',
      },
      {
        id: 'm-16',
        questionNo: 'Q12',
        chapter: 'Vector Algebra',
        category: 'Misread Question',
        questionFormat: 'MCQ',
        marksLost: 2,
        note: 'Computed projection of vector B on A instead of A on B.',
      },
    ],
    takeaway:
      'Highlight the target vector in projection questions and double-check skew-line distance formulas.',
  },
  {
    id: 'chem-physical-01',
    title: 'Unit Test 2 — Electrochemistry & Kinetics',
    subject: 'Chemistry',
    type: 'Unit Test',
    date: '2026-10-08',
    marksScored: 41,
    maxMarks: 50,
    durationMins: 90,
    chaptersTested: ['Solutions', 'Electrochemistry', 'Chemical Kinetics'],
    mistakes: [
      {
        id: 'm-17',
        questionNo: 'Q05',
        chapter: 'Electrochemistry',
        category: 'Calculation Error',
        questionFormat: 'Numerical',
        marksLost: 3,
        note: 'Incorrect log10 value approximation in Nernst equation.',
      },
      {
        id: 'm-18',
        questionNo: 'Q11',
        chapter: 'Chemical Kinetics',
        category: 'Formula / Sign Slip',
        questionFormat: 'Numerical',
        marksLost: 3,
        note: 'Dropped factor of 2.303 when converting natural log rate expression.',
      },
      {
        id: 'm-19',
        questionNo: 'Q16',
        chapter: 'Solutions',
        category: 'Conceptual Gap',
        questionFormat: 'Short Answer',
        marksLost: 3,
        note: 'Assumed complete dissociation (i = 2) for a weak electrolyte without alpha.',
      },
    ],
    takeaway:
      'Keep a quick check for van ’t Hoff factor degree of dissociation and 2.303 log conversions in numericals.',
  },
];

export function formatTestDate(isoDate) {
  if (!isoDate) return '';
  const date = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(date.getTime())) return isoDate;
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function getAccuracy(test) {
  if (!test || !test.maxMarks) return 0;
  return Math.round((test.marksScored / test.maxMarks) * 1000) / 10;
}

export function getDominantMistakeCategory(test) {
  if (!test?.mistakes?.length) return 'No errors logged';
  const totals = {};
  for (const item of test.mistakes) {
    totals[item.category] = (totals[item.category] || 0) + Number(item.marksLost || 0);
  }
  return Object.entries(totals).sort((a, b) => b[1] - a[1])[0]?.[0] || 'No errors logged';
}

export function getRecoverableMarks(test) {
  if (!test?.mistakes?.length) return 0;
  return test.mistakes
    .filter((m) => m.category !== 'Conceptual Gap')
    .reduce((sum, m) => sum + Number(m.marksLost || 0), 0);
}

const INITIAL_SAMPLE_TEST_IDS = new Set(INITIAL_SAMPLE_TESTS.map((t) => t.id));

export function getProfileScopedTests(tests, profile) {
  if (!Array.isArray(tests)) return [];
  // Authenticated users' tests are already user-scoped in Firestore:
  // preserve all historical records even if a subject is later deselected or removed.
  if (!profile?.isDemo) {
    return tests;
  }
  if (!profile?.subjects?.length) return tests;
  const allowed = new Set(
    profile.subjects.map((s) => collapseWhitespace(s).toLowerCase())
  );
  return tests.filter(
    (t) =>
      !INITIAL_SAMPLE_TEST_IDS.has(t.id) ||
      allowed.has(collapseWhitespace(t.subject).toLowerCase())
  );
}

/**
 * Computes subject-level performance, chapter coverage & mistake recurrence,
 * category distributions, and recurrence-prioritized practice focus.
 * Safely handles legacy test documents that lack `chaptersTested` or `questionFormat`.
 */
export function computePerformanceAnalytics(tests = []) {
  if (!tests.length) {
    return {
      averageAccuracy: 0,
      testsCount: 0,
      subjectsLabel: 'No subjects logged',
      topCategory: 'None yet',
      topCategoryShare: 0,
      avgRecoverableMarks: 0,
      totalLostMarksAcrossTests: 0,
      totalLoggedMistakeMarks: 0,
      uncategorizedLostMarks: 0,
      testsWithChaptersCovered: 0,
      legacyTestsWithoutChaptersCovered: 0,
      testsWithMistakeLogs: 0,
      totalMistakesLogged: 0,
      subjectPerformance: [],
      categoryBreakdown: [],
      chaptersCovered: [],
      chaptersWithMistakes: [],
      recurringChapters: [],
      priorityChapters: [],
    };
  }

  // Sort newest-first so recent notes reflect latest tests
  const sortedTests = [...tests].sort((a, b) =>
    String(b.date || '').localeCompare(String(a.date || ''))
  );

  const averageAccuracy =
    Math.round(
      (sortedTests.reduce((sum, t) => sum + getAccuracy(t), 0) / sortedTests.length) *
        10
    ) / 10;

  const uniqueSubjects = Array.from(
    new Set(sortedTests.map((t) => collapseWhitespace(t.subject)).filter(Boolean))
  );
  const subjectsLabel = uniqueSubjects.slice(0, 3).join(', ');

  const categoryMarks = {};
  const subjectMap = new Map();
  const chapterMap = new Map();

  let totalMistakeMarks = 0;
  let totalRecoverableMarks = 0;
  let totalLostMarksAcrossTests = 0;
  let testsWithChaptersCovered = 0;
  let legacyTestsWithoutChaptersCovered = 0;
  let testsWithMistakeLogs = 0;
  let totalMistakesLogged = 0;

  const ensureChapterRecord = (subject, chapterLabel) => {
    const cleanSubject = collapseWhitespace(subject);
    const cleanChapter = collapseWhitespace(chapterLabel);
    const key = `${cleanSubject.toLowerCase()}::${cleanChapter.toLowerCase()}`;

    if (!chapterMap.has(key)) {
      chapterMap.set(key, {
        subject: cleanSubject,
        chapter: cleanChapter,
        coveringTestIds: new Set(),
        explicitCoverageTestIds: new Set(),
        mistakeTestIds: new Set(),
        mistakeCount: 0,
        marksLost: 0,
        conceptualMarksLost: 0,
        categoryCounts: {},
        categoryMarks: {},
        questionFormats: {},
        notes: [],
        firstTestId: null,
        latestTestId: null,
        latestTestDate: '',
      });
    }
    return chapterMap.get(key);
  };

  for (const test of sortedTests) {
    const subjectName = collapseWhitespace(test.subject) || 'General';
    const subjectKey = subjectName.toLowerCase();
    const scored = Number(test.marksScored || 0);
    const max = Number(test.maxMarks || 0);
    const testLost = Math.max(0, max - scored);
    totalLostMarksAcrossTests += testLost;

    if (!subjectMap.has(subjectKey)) {
      subjectMap.set(subjectKey, {
        subject: subjectName,
        testsCount: 0,
        totalMarksScored: 0,
        totalMaxMarks: 0,
        totalLostMarks: 0,
        loggedMistakeMarks: 0,
        mistakesLoggedCount: 0,
        chaptersCoveredSet: new Map(),
      });
    }
    const subjEntry = subjectMap.get(subjectKey);
    subjEntry.testsCount += 1;
    subjEntry.totalMarksScored += scored;
    subjEntry.totalMaxMarks += max;
    subjEntry.totalLostMarks += testLost;

    const rawChaptersTested = Array.isArray(test.chaptersTested)
      ? deduplicateChapters(test.chaptersTested)
      : [];

    if (rawChaptersTested.length > 0) {
      testsWithChaptersCovered += 1;
      for (const chap of rawChaptersTested) {
        const rec = ensureChapterRecord(subjectName, chap);
        rec.coveringTestIds.add(test.id);
        rec.explicitCoverageTestIds.add(test.id);
        if (!rec.firstTestId) rec.firstTestId = test.id;
        subjEntry.chaptersCoveredSet.set(chap.toLowerCase(), chap);
      }
    } else {
      legacyTestsWithoutChaptersCovered += 1;
    }

    const mistakes = Array.isArray(test.mistakes) ? test.mistakes : [];
    if (mistakes.length > 0) {
      testsWithMistakeLogs += 1;
    }

    for (const mistake of mistakes) {
      const lost = Number(mistake.marksLost || 0);
      const category = mistake.category || 'Other';
      const chapterLabel = normalizeChapterLabel(
        mistake.chapter || 'General',
        rawChaptersTested
      );

      totalMistakeMarks += lost;
      totalMistakesLogged += 1;
      subjEntry.loggedMistakeMarks += lost;
      subjEntry.mistakesLoggedCount += 1;

      categoryMarks[category] = (categoryMarks[category] || 0) + lost;
      if (category !== 'Conceptual Gap') {
        totalRecoverableMarks += lost;
      }

      const rec = ensureChapterRecord(subjectName, chapterLabel);
      rec.coveringTestIds.add(test.id);
      rec.mistakeTestIds.add(test.id);
      rec.mistakeCount += 1;
      rec.marksLost += lost;
      if (category === 'Conceptual Gap') {
        rec.conceptualMarksLost += lost;
      }
      if (!rec.firstTestId) rec.firstTestId = test.id;
      if (!rec.latestTestDate || String(test.date || '') >= rec.latestTestDate) {
        rec.latestTestDate = String(test.date || '');
        rec.latestTestId = test.id;
      }

      rec.categoryCounts[category] = (rec.categoryCounts[category] || 0) + 1;
      rec.categoryMarks[category] = (rec.categoryMarks[category] || 0) + lost;

      if (mistake.questionFormat) {
        rec.questionFormats[mistake.questionFormat] =
          (rec.questionFormats[mistake.questionFormat] || 0) + 1;
      }

      const cleanNote = collapseWhitespace(mistake.note);
      if (cleanNote && cleanNote !== 'Logged for review.') {
        rec.notes.push({
          testId: test.id,
          testTitle: test.title,
          date: test.date || '',
          category,
          questionFormat: mistake.questionFormat || null,
          marksLost: lost,
          note: cleanNote,
        });
      }
    }
  }

  const subjectPerformance = Array.from(subjectMap.values())
    .map((entry) => ({
      subject: entry.subject,
      testsCount: entry.testsCount,
      totalMarksScored: entry.totalMarksScored,
      totalMaxMarks: entry.totalMaxMarks,
      overallAccuracy: entry.totalMaxMarks
        ? Math.round((entry.totalMarksScored / entry.totalMaxMarks) * 1000) / 10
        : 0,
      totalLostMarks: Math.round(entry.totalLostMarks * 10) / 10,
      loggedMistakeMarks: Math.round(entry.loggedMistakeMarks * 10) / 10,
      uncategorizedLostMarks: Math.max(
        0,
        Math.round((entry.totalLostMarks - entry.loggedMistakeMarks) * 10) / 10
      ),
      mistakesLoggedCount: entry.mistakesLoggedCount,
      chaptersCovered: Array.from(entry.chaptersCoveredSet.values()),
    }))
    .sort((a, b) => a.overallAccuracy - b.overallAccuracy);

  const categoryBreakdown = MISTAKE_CATEGORIES.map((category) => {
    const marks = categoryMarks[category] || 0;
    const share = totalMistakeMarks
      ? Math.round((marks / totalMistakeMarks) * 100)
      : 0;
    return { category, marks, share };
  })
    .filter((entry) => entry.marks > 0)
    .sort((a, b) => b.marks - a.marks);

  const topEntry = categoryBreakdown[0] || { category: 'None yet', share: 0 };

  const allChapters = Array.from(chapterMap.values()).map((rec) => {
    const testsCoveringCount = rec.coveringTestIds.size;
    const explicitCoverageCount = rec.explicitCoverageTestIds.size;
    const distinctTestsWithMistakes = rec.mistakeTestIds.size;
    const isRecurring = distinctTestsWithMistakes >= 2;

    const categoryDistribution = Object.keys(rec.categoryCounts)
      .map((category) => ({
        category,
        count: rec.categoryCounts[category],
        marksLost: rec.categoryMarks[category] || 0,
        share: rec.marksLost
          ? Math.round(((rec.categoryMarks[category] || 0) / rec.marksLost) * 100)
          : 0,
      }))
      .sort((a, b) => b.marksLost - a.marksLost || b.count - a.count);

    const dominantCategory = categoryDistribution[0]?.category || null;

    let evidenceStatus = 'covered_no_mistakes_logged';
    if (isRecurring) {
      evidenceStatus = 'recurring_weakness';
    } else if (distinctTestsWithMistakes === 1) {
      evidenceStatus = 'single_test_mistake';
    }

    // Priority score weighs cross-test recurrence and recorded evidence, never raw marks alone
    const priorityScore =
      distinctTestsWithMistakes === 0
        ? 0
        : Math.round(
            (distinctTestsWithMistakes * 30 +
              rec.mistakeCount * 6 +
              rec.marksLost * 2 +
              rec.conceptualMarksLost * 1.5 +
              (rec.notes.length > 0 ? 3 : 0)) *
              10
          ) / 10;

    return {
      subject: rec.subject,
      chapter: rec.chapter,
      testsCoveringCount,
      explicitCoverageCount,
      distinctTestsWithMistakes,
      mistakeCount: rec.mistakeCount,
      occurrences: rec.mistakeCount,
      marksLost: Math.round(rec.marksLost * 10) / 10,
      isRecurring,
      evidenceStatus,
      dominantCategory,
      categoryDistribution,
      questionFormats: rec.questionFormats,
      recentNotes: rec.notes.slice(0, 3),
      testId: rec.latestTestId || rec.firstTestId,
      priorityScore,
    };
  });

  const chaptersCovered = [...allChapters].sort(
    (a, b) =>
      b.testsCoveringCount - a.testsCoveringCount ||
      a.chapter.localeCompare(b.chapter)
  );

  const chaptersWithMistakes = allChapters
    .filter((c) => c.distinctTestsWithMistakes > 0)
    .sort(
      (a, b) =>
        b.priorityScore - a.priorityScore ||
        b.distinctTestsWithMistakes - a.distinctTestsWithMistakes ||
        b.marksLost - a.marksLost
    );

  const recurringChapters = chaptersWithMistakes.filter((c) => c.isRecurring);
  const priorityChapters = chaptersWithMistakes.slice(0, 4);

  return {
    averageAccuracy,
    testsCount: sortedTests.length,
    subjectsLabel,
    topCategory: topEntry.category,
    topCategoryShare: topEntry.share,
    avgRecoverableMarks:
      Math.round((totalRecoverableMarks / sortedTests.length) * 10) / 10,
    totalLostMarksAcrossTests: Math.round(totalLostMarksAcrossTests * 10) / 10,
    totalLoggedMistakeMarks: Math.round(totalMistakeMarks * 10) / 10,
    uncategorizedLostMarks: Math.max(
      0,
      Math.round((totalLostMarksAcrossTests - totalMistakeMarks) * 10) / 10
    ),
    testsWithChaptersCovered,
    legacyTestsWithoutChaptersCovered,
    testsWithMistakeLogs,
    totalMistakesLogged,
    subjectPerformance,
    categoryBreakdown,
    chaptersCovered,
    chaptersWithMistakes,
    recurringChapters,
    priorityChapters,
  };
}

export function computeDashboardSummary(tests) {
  return computePerformanceAnalytics(tests);
}

export function getSmartPracticeFocus(tests, profile, options = {}) {
  const scopedTests = getProfileScopedTests(tests || [], profile);
  const analytics = computePerformanceAnalytics(scopedTests);
  const isDemo = Boolean(options.isDemo ?? profile?.isDemo);

  let evidenceLevel = 'none';
  let evidenceSummary = 'No recorded tests found for your active subjects yet.';
  let emptyState = {
    isEmpty: true,
    reason: 'no_tests',
    message:
      'Log at least one test with chapters covered and mistake details to unlock personalised Smart Practice.',
  };

  if (analytics.testsCount > 0 && analytics.chaptersWithMistakes.length === 0) {
    evidenceLevel = 'low';
    evidenceSummary =
      analytics.uncategorizedLostMarks > 0
        ? `Found ${analytics.testsCount} test(s) with ${analytics.uncategorizedLostMarks} uncategorized lost marks, but no specific chapter mistakes were logged yet.`
        : `Found ${analytics.testsCount} test(s) covering ${analytics.chaptersCovered.length} chapter(s) with no mistakes logged yet. Insufficient evidence to assume mastery or pinpoint weak chapters.`;
    emptyState = {
      isEmpty: true,
      reason: 'no_mistake_evidence',
      message:
        'Tests have been recorded, but no chapter-level mistakes have been logged yet. Add mistake details on a test to target specific weak chapters.',
    };
  } else if (analytics.chaptersWithMistakes.length > 0) {
    emptyState = { isEmpty: false, reason: null, message: null };
    if (
      analytics.recurringChapters.length > 0 ||
      (analytics.testsWithMistakeLogs >= 3 && analytics.totalMistakesLogged >= 6)
    ) {
      evidenceLevel = 'strong';
      evidenceSummary = `Based on ${analytics.testsCount} tests, ${analytics.totalMistakesLogged} logged mistakes, and ${analytics.recurringChapters.length} recurring chapter pattern(s).`;
    } else if (analytics.totalMistakesLogged >= 2) {
      evidenceLevel = 'moderate';
      evidenceSummary = `Based on ${analytics.testsCount} test(s) and ${analytics.totalMistakesLogged} logged mistake(s). Log more tests across chapters to confirm recurring trends.`;
    } else {
      evidenceLevel = 'low';
      evidenceSummary = `Early signal from ${analytics.totalMistakesLogged} logged mistake in ${analytics.testsCount} test(s).`;
    }
  }

  return {
    dataMode: isDemo ? 'demo' : 'authenticated',
    hasSufficientData: !emptyState.isEmpty,
    emptyState,
    profile: {
      board: profile?.board || 'CBSE',
      classLevel: profile?.classLevel || 12,
      stream: profile?.stream || null,
      subjects: profile?.subjects || [],
      academicSession: profile?.academicSession || null,
    },
    evidence: {
      level: evidenceLevel,
      summary: evidenceSummary,
      testsAnalyzed: analytics.testsCount,
      testsWithChaptersCovered: analytics.testsWithChaptersCovered,
      legacyTestsWithoutChaptersCovered: analytics.legacyTestsWithoutChaptersCovered,
      testsWithMistakeLogs: analytics.testsWithMistakeLogs,
      totalMistakesLogged: analytics.totalMistakesLogged,
      uncategorizedLostMarks: analytics.uncategorizedLostMarks,
    },
    subjectPerformance: analytics.subjectPerformance,
    chaptersCovered: analytics.chaptersCovered,
    chaptersWithMistakes: analytics.chaptersWithMistakes,
    recurringChapters: analytics.recurringChapters,
    weakChapters: analytics.priorityChapters,
    dominantMistakePattern: analytics.topCategory,
    categoryBreakdown: analytics.categoryBreakdown,
  };
}
