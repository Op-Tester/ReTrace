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
    mistakes: [
      {
        id: 'm-1',
        questionNo: 'Q14',
        chapter: 'Ray Optics',
        category: 'Formula / Sign Slip',
        marksLost: 3,
        note: 'Applied positive focal length for a concave lens in the combined lens equation.',
      },
      {
        id: 'm-2',
        questionNo: 'Q19',
        chapter: 'Alternating Current',
        category: 'Formula / Sign Slip',
        marksLost: 3,
        note: 'Swapped inductive and capacitive reactance order while computing phase angle.',
      },
      {
        id: 'm-3',
        questionNo: 'Q27',
        chapter: 'Electromagnetic Induction',
        category: 'Conceptual Gap',
        marksLost: 4,
        note: 'Misidentified direction of induced current when loop exits non-uniform field.',
      },
      {
        id: 'm-4',
        questionNo: 'Q31',
        chapter: 'Wave Optics',
        category: 'Calculation Error',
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
    mistakes: [
      {
        id: 'm-5',
        questionNo: 'Q09',
        chapter: 'Definite Integrals',
        category: 'Formula / Sign Slip',
        marksLost: 4,
        note: 'Forgot to change upper and lower limits after substituting u = tan(x).',
      },
      {
        id: 'm-6',
        questionNo: 'Q21',
        chapter: 'Differential Equations',
        category: 'Calculation Error',
        marksLost: 3,
        note: 'Sign error when integrating the integrating factor e^(-2 ln x).',
      },
      {
        id: 'm-7',
        questionNo: 'Q29',
        chapter: 'Application of Integrals',
        category: 'Time Pressure',
        marksLost: 4,
        note: 'Left final area subtraction incomplete during the last 5 minutes.',
      },
      {
        id: 'm-8',
        questionNo: 'Q04',
        chapter: 'Indefinite Integrals',
        category: 'Misread Question',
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
    mistakes: [
      {
        id: 'm-9',
        questionNo: 'Q06',
        chapter: 'Aldehydes & Ketones',
        category: 'Conceptual Gap',
        marksLost: 3,
        note: 'Confused cross-aldol major product under dilute NaOH heat condition.',
      },
      {
        id: 'm-10',
        questionNo: 'Q11',
        chapter: 'Amines',
        category: 'Conceptual Gap',
        marksLost: 3,
        note: 'Reversed basicity order of secondary vs tertiary aliphatic amines in aqueous phase.',
      },
      {
        id: 'm-11',
        questionNo: 'Q15',
        chapter: 'Aldehydes & Ketones',
        category: 'Misread Question',
        marksLost: 3,
        note: 'Wrote Tollens test observation instead of distinguishing chemical equation.',
      },
    ],
    takeaway:
      'Aqueous basicity orders and cross-aldol conditions need side-by-side comparison before the next organic mock.',
  },
  {
    id: 'phy-electro-01',
    title: 'Unit Test 3 — Electrostatics & Current Electricity',
    subject: 'Physics',
    type: 'Unit Test',
    date: '2026-10-24',
    marksScored: 40,
    maxMarks: 50,
    durationMins: 90,
    mistakes: [
      {
        id: 'm-12',
        questionNo: 'Q08',
        chapter: 'Capacitors',
        category: 'Formula / Sign Slip',
        marksLost: 3,
        note: 'Used C = C1 + C2 for series capacitor network instead of reciprocal sum.',
      },
      {
        id: 'm-13',
        questionNo: 'Q14',
        chapter: 'Kirchhoff Laws',
        category: 'Calculation Error',
        marksLost: 4,
        note: 'Arithmetic slip solving two simultaneous loop equations.',
      },
      {
        id: 'm-14',
        questionNo: 'Q18',
        chapter: 'Gauss Law',
        category: 'Time Pressure',
        marksLost: 3,
        note: 'Skipped plotting the E vs r graph inside the non-conducting sphere.',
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
    mistakes: [
      {
        id: 'm-15',
        questionNo: 'Q07',
        chapter: '3D Lines & Planes',
        category: 'Formula / Sign Slip',
        marksLost: 4,
        note: 'Used vector dot product instead of cross product denominator in shortest distance.',
      },
      {
        id: 'm-16',
        questionNo: 'Q12',
        chapter: 'Vector Algebra',
        category: 'Misread Question',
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
    mistakes: [
      {
        id: 'm-17',
        questionNo: 'Q05',
        chapter: 'Electrochemistry',
        category: 'Calculation Error',
        marksLost: 3,
        note: 'Incorrect log10 value approximation in Nernst equation.',
      },
      {
        id: 'm-18',
        questionNo: 'Q11',
        chapter: 'Chemical Kinetics',
        category: 'Formula / Sign Slip',
        marksLost: 3,
        note: 'Dropped factor of 2.303 when converting natural log rate expression.',
      },
      {
        id: 'm-19',
        questionNo: 'Q16',
        chapter: 'Solutions',
        category: 'Conceptual Gap',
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

export function computeDashboardSummary(tests) {
  if (!tests.length) {
    return {
      averageAccuracy: 0,
      testsCount: 0,
      subjectsLabel: 'No subjects logged',
      topCategory: 'None yet',
      topCategoryShare: 0,
      avgRecoverableMarks: 0,
      categoryBreakdown: [],
      priorityChapters: [],
    };
  }

  const averageAccuracy =
    Math.round(
      (tests.reduce((sum, t) => sum + getAccuracy(t), 0) / tests.length) * 10
    ) / 10;

  const uniqueSubjects = Array.from(new Set(tests.map((t) => t.subject)));
  const subjectsLabel = uniqueSubjects.slice(0, 3).join(', ');

  const categoryMarks = {};
  const chapterImpact = {};
  let totalMistakeMarks = 0;
  let totalRecoverableMarks = 0;

  for (const test of tests) {
    for (const mistake of test.mistakes || []) {
      const lost = Number(mistake.marksLost || 0);
      totalMistakeMarks += lost;
      categoryMarks[mistake.category] = (categoryMarks[mistake.category] || 0) + lost;
      if (mistake.category !== 'Conceptual Gap') {
        totalRecoverableMarks += lost;
      }

      const chapterKey = `${test.subject}::${mistake.chapter}`;
      if (!chapterImpact[chapterKey]) {
        chapterImpact[chapterKey] = {
          subject: test.subject,
          chapter: mistake.chapter,
          marksLost: 0,
          testId: test.id,
          occurrences: 0,
        };
      }
      chapterImpact[chapterKey].marksLost += lost;
      chapterImpact[chapterKey].occurrences += 1;
    }
  }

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

  const priorityChapters = Object.values(chapterImpact)
    .sort((a, b) => b.marksLost - a.marksLost)
    .slice(0, 4);

  return {
    averageAccuracy,
    testsCount: tests.length,
    subjectsLabel,
    topCategory: topEntry.category,
    topCategoryShare: topEntry.share,
    avgRecoverableMarks: Math.round((totalRecoverableMarks / tests.length) * 10) / 10,
    categoryBreakdown,
    priorityChapters,
  };
}

export function getProfileScopedTests(tests, profile) {
  if (!profile?.subjects?.length) return tests;
  const allowed = new Set(profile.subjects.map((s) => s.toLowerCase()));
  return tests.filter((t) => allowed.has((t.subject || '').toLowerCase()));
}

export function getSmartPracticeFocus(tests, profile) {
  const scopedTests = getProfileScopedTests(tests, profile);
  const summary = computeDashboardSummary(scopedTests);
  return {
    board: profile?.board || 'CBSE',
    classLevel: profile?.classLevel || 12,
    stream: profile?.stream || null,
    subjects: profile?.subjects || [],
    weakChapters: summary.priorityChapters,
    dominantMistakePattern: summary.topCategory,
  };
}

