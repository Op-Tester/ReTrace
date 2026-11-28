export const BOARD_OPTIONS = ['CBSE'];

export const CLASS_LEVELS = [10, 11, 12];

export const STREAM_OPTIONS = [
  { id: 'Science', label: 'Science', description: 'Physics, Chemistry, Mathematics / Biology' },
  { id: 'Commerce', label: 'Commerce', description: 'Accountancy, Business Studies, Economics' },
  { id: 'Humanities', label: 'Humanities / Arts', description: 'History, Political Science, Geography, Psychology' },
];

export function getCurrentAcademicSession() {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth(); // 0-indexed: April is 3
  const startYear = month >= 3 ? year : year - 1;
  const endShort = String(startYear + 1).slice(-2);
  return `${startYear}-${endShort}`;
}

export function getAcademicSessionOptions() {
  const current = getCurrentAcademicSession();
  const startYear = Number(current.split('-')[0]) || 2026;
  return [startYear - 1, startYear, startYear + 1].map((yr) => {
    const endShort = String(yr + 1).slice(-2);
    return `${yr}-${endShort}`;
  });
}

export const CLASS_10_CATALOGUE = {
  core: ['Science', 'Social Science'],
  mathVariants: ['Mathematics (Standard)', 'Mathematics (Basic)'],
  languages: [
    'English Language & Literature',
    'Hindi Course A',
    'Hindi Course B',
    'Sanskrit',
    'French',
    'German',
  ],
  additional: [
    'Information Technology',
    'Computer Applications',
    'Artificial Intelligence',
    'Home Science',
    'Painting',
  ],
};

export const SENIOR_CATALOGUE = {
  Science: {
    core: [
      'Physics',
      'Chemistry',
      'Mathematics',
      'Biology',
      'Computer Science',
      'Informatics Practices',
      'Biotechnology',
      'Engineering Graphics',
    ],
  },
  Commerce: {
    core: [
      'Accountancy',
      'Business Studies',
      'Economics',
      'Applied Mathematics',
      'Mathematics',
      'Entrepreneurship',
      'Informatics Practices',
    ],
  },
  Humanities: {
    core: [
      'History',
      'Political Science',
      'Geography',
      'Economics',
      'Psychology',
      'Sociology',
      'Legal Studies',
      'Home Science',
      'Fine Arts',
    ],
  },
  languages: [
    'English Core',
    'English Elective',
    'Hindi Core',
    'Hindi Elective',
    'Sanskrit Core',
    'French',
  ],
  crossStreamAndOptional: [
    'Physical Education',
    'Applied Mathematics',
    'Mathematics',
    'Economics',
    'Psychology',
    'Computer Science',
    'Informatics Practices',
    'Entrepreneurship',
    'Fine Arts',
    'Legal Studies',
    'Home Science',
    'Yoga',
  ],
};

export function getDefaultSubjectsForSetup(classLevel, stream) {
  if (Number(classLevel) === 10) {
    return [
      'English Language & Literature',
      'Mathematics (Standard)',
      'Science',
      'Social Science',
    ];
  }
  if (stream === 'Commerce') {
    return ['English Core', 'Accountancy', 'Business Studies', 'Economics'];
  }
  if (stream === 'Humanities') {
    return ['English Core', 'History', 'Political Science', 'Economics'];
  }
  return ['English Core', 'Physics', 'Chemistry', 'Mathematics'];
}

export function getChaptersForSubject(subject, classLevel) {
  const key = (subject || '').toLowerCase();
  const isClass10 = Number(classLevel) === 10;

  if (key.includes('physics')) {
    return Number(classLevel) === 11
      ? ['Kinematics', 'Laws of Motion', 'Work, Energy & Power', 'Rotational Motion', 'Gravitation', 'Thermodynamics', 'Waves & Oscillations']
      : ['Electrostatics', 'Current Electricity', 'Capacitors', 'Moving Charges & Magnetism', 'Electromagnetic Induction', 'Alternating Current', 'Ray Optics', 'Wave Optics', 'Semiconductor Electronics'];
  }
  if (key.includes('chemistry')) {
    return Number(classLevel) === 11
      ? ['Atomic Structure', 'Chemical Bonding', 'Thermodynamics', 'Chemical Equilibrium', 'Redox Reactions', 'Hydrocarbons']
      : ['Solutions', 'Electrochemistry', 'Chemical Kinetics', 'd & f Block Elements', 'Coordination Compounds', 'Haloalkanes & Haloarenes', 'Aldehydes & Ketones', 'Amines', 'Biomolecules'];
  }
  if (key.includes('math')) {
    if (isClass10) {
      return ['Real Numbers', 'Polynomials', 'Quadratic Equations', 'Arithmetic Progressions', 'Triangles', 'Coordinate Geometry', 'Trigonometry', 'Circles', 'Surface Areas & Volumes', 'Statistics & Probability'];
    }
    if (Number(classLevel) === 11) {
      return ['Sets & Functions', 'Trigonometric Functions', 'Complex Numbers', 'Permutations & Combinations', 'Straight Lines', 'Conic Sections', 'Limits & Derivatives', 'Probability'];
    }
    return ['Relations & Functions', 'Matrices & Determinants', 'Continuity & Differentiability', 'Applications of Derivatives', 'Definite Integrals', 'Indefinite Integrals', 'Differential Equations', 'Vector Algebra', '3D Lines & Planes', 'Linear Programming', 'Probability'];
  }
  if (key.includes('biology')) {
    return Number(classLevel) === 11
      ? ['Biological Classification', 'Plant Kingdom', 'Cell Cycle & Division', 'Photosynthesis', 'Respiration in Plants', 'Human Physiology']
      : ['Sexual Reproduction in Flowering Plants', 'Human Reproduction', 'Principles of Inheritance', 'Molecular Basis of Inheritance', 'Evolution', 'Biotechnology', 'Ecosystem & Biodiversity'];
  }
  if (key.includes('science') && isClass10) {
    return ['Chemical Reactions & Equations', 'Acids, Bases & Salts', 'Metals & Non-metals', 'Carbon & its Compounds', 'Life Processes', 'Control & Coordination', 'Light — Reflection & Refraction', 'Electricity', 'Magnetic Effects of Electric Current'];
  }
  if (key.includes('social science')) {
    return ['Nationalism in Europe', 'Nationalism in India', 'Resources & Development', 'Power Sharing', 'Federalism', 'Sectors of the Indian Economy', 'Money & Credit'];
  }
  if (key.includes('accountancy')) {
    return ['Partnership Fundamentals', 'Goodwill & Reconstitution', 'Issue of Shares & Debentures', 'Financial Statements Analysis', 'Accounting Ratios', 'Cash Flow Statement'];
  }
  if (key.includes('business studies')) {
    return ['Nature & Significance of Management', 'Principles of Management', 'Business Environment', 'Planning & Organising', 'Staffing & Directing', 'Financial Management', 'Marketing Management'];
  }
  if (key.includes('economics')) {
    return ['National Income & Aggregates', 'Money & Banking', 'Income & Employment Determination', 'Government Budget', 'Balance of Payments', 'Indian Economic Development'];
  }
  if (key.includes('computer') || key.includes('informatics')) {
    return ['Functions & File Handling', 'Data Structures (Stacks)', 'Database Management & SQL', 'Computer Networks', 'Pandas DataFrames', 'Societal Impacts'];
  }
  if (key.includes('english')) {
    return ['Reading Comprehension', 'Analytical Paragraph & Letter Writing', 'Prose — Extracts & Short Answers', 'Poetry — Literary Devices', 'Long Reading & Theme Analysis'];
  }
  if (key.includes('history')) {
    return ['Bricks, Beads & Bones', 'Kings, Farmers & Towns', 'Bhakti-Sufi Traditions', 'Rebels and the Raj', 'Mahatma Gandhi & Nationalist Movement', 'Framing the Constitution'];
  }
  if (key.includes('political science')) {
    return ['End of Bipolarity', 'Contemporary South Asia', 'International Organisations', 'Challenges of Nation Building', 'Era of One-Party Dominance', 'Regional Aspirations'];
  }
  if (key.includes('psychology')) {
    return ['Variations in Psychological Attributes', 'Self & Personality', 'Meeting Life Challenges', 'Psychological Disorders', 'Therapeutic Approaches', 'Attitude & Social Cognition'];
  }

  return ['Unit 1', 'Unit 2', 'Unit 3', 'Full Syllabus Review'];
}

export function getStandardSubjectsForClass(classLevel) {
  if (Number(classLevel) === 10) {
    return [
      ...CLASS_10_CATALOGUE.core,
      ...CLASS_10_CATALOGUE.mathVariants,
      ...CLASS_10_CATALOGUE.languages,
      ...CLASS_10_CATALOGUE.additional,
    ];
  }
  return [
    ...SENIOR_CATALOGUE.Science.core,
    ...SENIOR_CATALOGUE.Commerce.core,
    ...SENIOR_CATALOGUE.Humanities.core,
    ...SENIOR_CATALOGUE.languages,
    ...SENIOR_CATALOGUE.crossStreamAndOptional,
  ];
}

export function cleanSubjectLabel(value) {
  return String(value || '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function deduplicateSubjectsList(items = []) {
  const seen = new Set();
  const result = [];
  for (const raw of Array.isArray(items) ? items : []) {
    const clean = cleanSubjectLabel(raw);
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(clean);
  }
  return result;
}

export function resolveCustomSubjects(subjects = [], storedCustomSubjects, classLevel) {
  const standardKeys = new Set(
    getStandardSubjectsForClass(classLevel).map((s) => s.toLowerCase())
  );
  const fromStored = Array.isArray(storedCustomSubjects)
    ? storedCustomSubjects.filter((s) => {
        const clean = cleanSubjectLabel(s);
        return clean && !standardKeys.has(clean.toLowerCase());
      })
    : [];
  const fromSelected = (Array.isArray(subjects) ? subjects : []).filter((s) => {
    const clean = cleanSubjectLabel(s);
    return clean && !standardKeys.has(clean.toLowerCase());
  });
  return deduplicateSubjectsList([...fromStored, ...fromSelected]);
}

export const DEMO_PROFILE = {
  displayName: 'Aarav Sharma',
  email: 'demo@retrace.app',
  board: 'CBSE',
  classLevel: 12,
  stream: 'Science',
  subjects: ['Physics', 'Chemistry', 'Mathematics', 'English Core', 'Computer Science'],
  customSubjects: [],
  academicSession: getCurrentAcademicSession(),
  onboardingCompleted: true,
  isDemo: true,
};
