import {
  ArrowLeft,
  Check,
  ChevronDown,
  Info,
  Plus,
  Trash2,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useProfile } from '../context/ProfileContext';
import { useTests } from '../context/TestsContext';
import { MISTAKE_CATEGORIES, TEST_TYPES } from '../data/sampleTests';
import { getChaptersForSubject } from '../data/subjectCatalogue';
import {
  deduplicateChapters,
  normalizeChapterLabel,
  QUESTION_FORMATS,
} from '../utils/chapterUtils';
import { getTodayLocalDate, validateTestDate } from '../utils/dateUtils';

const CUSTOM_CHAPTER_VALUE = '__custom__';

function createEmptyMistake(index) {
  return {
    id: `entry-${Date.now()}-${index}`,
    questionNo: '',
    chapter: '',
    customChapter: '',
    questionFormat: '',
    category: '',
    marksLost: '',
    note: '',
  };
}

function isMistakeRowEmpty(entry) {
  const hasChapter =
    entry.chapter === CUSTOM_CHAPTER_VALUE
      ? Boolean(entry.customChapter.trim())
      : Boolean(entry.chapter.trim());

  return (
    !entry.questionNo.trim() &&
    !hasChapter &&
    !entry.questionFormat &&
    !entry.category &&
    entry.marksLost === '' &&
    !entry.note.trim()
  );
}

export default function AddTestPage() {
  const navigate = useNavigate();
  const { testId } = useParams();
  const isEditMode = Boolean(testId);

  const { user } = useAuth();
  const { activeProfile } = useProfile();
  const { addTest, updateTest, getTestById, loadingTests } = useTests();

  const existingTest = isEditMode ? getTestById(testId) : null;
  const todayLocalDate = getTodayLocalDate();
  const hydratedTestIdRef = useRef(null);

  const profileSubjects = useMemo(
    () => (activeProfile?.subjects?.length ? activeProfile.subjects : []),
    [activeProfile?.subjects]
  );

  const selectableSubjects = useMemo(() => {
    if (
      isEditMode &&
      existingTest?.subject &&
      !profileSubjects.includes(existingTest.subject)
    ) {
      return [existingTest.subject, ...profileSubjects];
    }
    return profileSubjects;
  }, [isEditMode, existingTest?.subject, profileSubjects]);

  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [type, setType] = useState('');
  const [date, setDate] = useState(() => (testId ? '' : getTodayLocalDate()));
  const [dateError, setDateError] = useState('');
  const [marksScored, setMarksScored] = useState('');
  const [maxMarks, setMaxMarks] = useState('');
  const [durationMins, setDurationMins] = useState('');
  const [chaptersTested, setChaptersTested] = useState([]);
  const [customChapterInput, setCustomChapterInput] = useState('');
  const [chapterInputNotice, setChapterInputNotice] = useState('');
  const [takeaway, setTakeaway] = useState('');
  const [mistakes, setMistakes] = useState([createEmptyMistake(0)]);
  const [showAdditionalDetails, setShowAdditionalDetails] = useState(false);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Hydrate existing test when editing (preserving its original saved date)
  useEffect(() => {
    if (!isEditMode || !existingTest) return;
    if (hydratedTestIdRef.current === existingTest.id) return;

    hydratedTestIdRef.current = existingTest.id;

    const subjectChapters = getChaptersForSubject(
      existingTest.subject,
      activeProfile?.classLevel
    );
    const hydratedChapters = deduplicateChapters(
      [
        ...(Array.isArray(existingTest.chaptersTested)
          ? existingTest.chaptersTested
          : []),
        ...((existingTest.mistakes || []).map((m) => m.chapter).filter(Boolean)),
      ],
      subjectChapters
    );

    const hydratedMistakes =
      Array.isArray(existingTest.mistakes) && existingTest.mistakes.length > 0
        ? existingTest.mistakes.map((m, idx) => {
            const normalizedChap = normalizeChapterLabel(
              m.chapter || '',
              hydratedChapters
            );
            const inCovered = hydratedChapters.some(
              (c) => c.toLowerCase() === normalizedChap.toLowerCase()
            );
            return {
              id: m.id || `entry-${Date.now()}-${idx}`,
              questionNo: m.questionNo || '',
              chapter: inCovered ? normalizedChap : CUSTOM_CHAPTER_VALUE,
              customChapter: inCovered ? '' : normalizedChap,
              questionFormat: m.questionFormat || '',
              category: m.category || '',
              marksLost:
                m.marksLost !== undefined && m.marksLost !== null
                  ? String(m.marksLost)
                  : '',
              note:
                m.note && m.note !== 'Logged for review.' ? m.note : '',
            };
          })
        : [createEmptyMistake(0)];

    const hasDuration =
      existingTest.durationMins !== undefined &&
      existingTest.durationMins !== null &&
      existingTest.durationMins !== '';
    const hasTakeaway = Boolean(existingTest.takeaway?.trim());

    setTitle(existingTest.title || '');
    setSubject(existingTest.subject || '');
    setType(existingTest.type || '');
    setDate(existingTest.date || '');
    setDateError(validateTestDate(existingTest.date || ''));
    setMarksScored(
      existingTest.marksScored !== undefined && existingTest.marksScored !== null
        ? String(existingTest.marksScored)
        : ''
    );
    setMaxMarks(
      existingTest.maxMarks !== undefined && existingTest.maxMarks !== null
        ? String(existingTest.maxMarks)
        : ''
    );
    setDurationMins(hasDuration ? String(existingTest.durationMins) : '');
    setChaptersTested(hydratedChapters);
    setTakeaway(existingTest.takeaway || '');
    setMistakes(hydratedMistakes);
    setShowAdditionalDetails(hasDuration || hasTakeaway);
    setFormError('');
  }, [isEditMode, existingTest, activeProfile?.classLevel]);

  // If the student updates their profile and removes the currently chosen subject on a new test, reset to unselected
  useEffect(() => {
    if (!isEditMode && subject && !profileSubjects.includes(subject)) {
      setSubject('');
      setChaptersTested([]);
      setCustomChapterInput('');
      setChapterInputNotice('');
    }
  }, [isEditMode, profileSubjects, subject]);

  const catalogueChapters = useMemo(() => {
    if (!subject) return [];
    return deduplicateChapters(
      getChaptersForSubject(subject, activeProfile?.classLevel)
    );
  }, [subject, activeProfile?.classLevel]);

  const availableChaptersForSelection = useMemo(() => {
    return deduplicateChapters(
      [...catalogueChapters, ...chaptersTested],
      catalogueChapters
    );
  }, [catalogueChapters, chaptersTested]);

  const selectedChapterKeys = useMemo(() => {
    return new Set(chaptersTested.map((c) => c.toLowerCase()));
  }, [chaptersTested]);

  const handleSubjectChange = (nextSubject) => {
    setSubject(nextSubject);
    setChaptersTested([]);
    setCustomChapterInput('');
    setChapterInputNotice('');
    setMistakes((prev) =>
      prev.map((m) =>
        m.chapter === CUSTOM_CHAPTER_VALUE ? m : { ...m, chapter: '' }
      )
    );
  };

  const toggleChapterCovered = (chapterName) => {
    const normalized = normalizeChapterLabel(chapterName, catalogueChapters);
    const key = normalized.toLowerCase();
    setChapterInputNotice('');

    setChaptersTested((prev) => {
      const exists = prev.some((item) => item.toLowerCase() === key);
      const next = exists
        ? prev.filter((item) => item.toLowerCase() !== key)
        : deduplicateChapters([...prev, normalized], catalogueChapters);

      if (exists) {
        setMistakes((mPrev) =>
          mPrev.map((row) =>
            row.chapter !== CUSTOM_CHAPTER_VALUE &&
            row.chapter.toLowerCase() === key
              ? { ...row, chapter: '' }
              : row
          )
        );
      }

      return next;
    });
  };

  const handleAddCustomChapter = () => {
    if (!subject) {
      setChapterInputNotice('Select a subject first before adding a chapter.');
      return;
    }
    const normalized = normalizeChapterLabel(
      customChapterInput,
      availableChaptersForSelection
    );
    if (!normalized) {
      setChapterInputNotice('Enter a chapter name to add.');
      return;
    }

    const alreadySelected = chaptersTested.some(
      (item) => item.toLowerCase() === normalized.toLowerCase()
    );
    if (alreadySelected) {
      setChapterInputNotice(`"${normalized}" is already selected.`);
      setCustomChapterInput('');
      return;
    }

    setChaptersTested((prev) =>
      deduplicateChapters([...prev, normalized], catalogueChapters)
    );
    setCustomChapterInput('');
    setChapterInputNotice('');
  };

  const hasScoredValue = marksScored !== '';
  const hasMaxValue = maxMarks !== '';
  const numericScored = hasScoredValue ? Number(marksScored) : NaN;
  const numericMax = hasMaxValue ? Number(maxMarks) : NaN;
  const marksValidForSummary =
    hasScoredValue &&
    hasMaxValue &&
    Number.isFinite(numericScored) &&
    Number.isFinite(numericMax) &&
    numericMax > 0 &&
    numericScored >= 0 &&
    numericScored <= numericMax;

  const accuracyPreview = marksValidForSummary
    ? Math.round((numericScored / numericMax) * 1000) / 10
    : null;
  const totalLost = marksValidForSummary
    ? Math.round((numericMax - numericScored) * 10) / 10
    : null;
  const loggedMistakeMarks = mistakes.reduce((sum, m) => {
    const val = Number(m.marksLost);
    return sum + (m.marksLost !== '' && Number.isFinite(val) && val > 0 ? val : 0);
  }, 0);

  const nonEmptyMistakeCount = mistakes.filter(
    (m) => !isMistakeRowEmpty(m)
  ).length;
  const showMistakeReminder =
    marksValidForSummary && totalLost > 0 && nonEmptyMistakeCount === 0;

  const updateMistake = (id, field, value) => {
    setMistakes((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
  };

  const addMistakeRow = () => {
    setMistakes((prev) => [...prev, createEmptyMistake(prev.length)]);
  };

  const removeMistakeRow = (id) => {
    setMistakes((prev) => (prev.length > 1 ? prev.filter((m) => m.id !== id) : prev));
  };

  const handleDateChange = (nextDate) => {
    setDate(nextDate);
    setDateError(validateTestDate(nextDate));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!title.trim()) {
      setFormError('Please enter a test title.');
      return;
    }
    if (!subject) {
      setFormError('Please select a subject from your academic profile.');
      return;
    }
    if (!type) {
      setFormError('Please select a test type.');
      return;
    }
    const dateValidationError = validateTestDate(date);
    if (dateValidationError) {
      setDateError(dateValidationError);
      setFormError(dateValidationError);
      return;
    }
    if (!hasScoredValue || !Number.isFinite(numericScored) || numericScored < 0) {
      setFormError('Please enter valid marks scored (0 or greater).');
      return;
    }
    if (!hasMaxValue || !Number.isFinite(numericMax) || numericMax <= 0) {
      setFormError('Please enter valid maximum marks greater than 0.');
      return;
    }
    if (numericScored > numericMax) {
      setFormError('Marks scored cannot exceed maximum marks.');
      return;
    }
    if (
      durationMins !== '' &&
      (!Number.isFinite(Number(durationMins)) || Number(durationMins) <= 0)
    ) {
      setFormError('Duration must be a positive number of minutes.');
      setShowAdditionalDetails(true);
      return;
    }

    const normalizedChaptersTested = deduplicateChapters(
      chaptersTested,
      catalogueChapters
    );
    if (normalizedChaptersTested.length === 0) {
      setFormError('Please select at least one chapter covered in this test.');
      return;
    }

    const nonEmptyMistakes = mistakes.filter((m) => !isMistakeRowEmpty(m));
    const mistakeChapterReference = [
      ...catalogueChapters,
      ...normalizedChaptersTested,
    ];

    const resolvedMistakes = [];
    for (let i = 0; i < nonEmptyMistakes.length; i += 1) {
      const m = nonEmptyMistakes[i];
      const rawChapter =
        m.chapter === CUSTOM_CHAPTER_VALUE ? m.customChapter : m.chapter;
      const resolvedChapter = normalizeChapterLabel(
        rawChapter,
        mistakeChapterReference
      );

      if (!resolvedChapter) {
        setFormError(`Please select or enter a chapter for Mistake #${i + 1}.`);
        return;
      }
      if (!m.category) {
        setFormError(`Please select a mistake category for Mistake #${i + 1}.`);
        return;
      }
      const lostVal = Number(m.marksLost);
      if (m.marksLost === '' || !Number.isFinite(lostVal) || lostVal <= 0) {
        setFormError(`Please enter valid marks lost (> 0) for Mistake #${i + 1}.`);
        return;
      }

      resolvedMistakes.push({
        id: m.id,
        questionNo: m.questionNo.trim() || `Q${i + 1}`,
        chapter: resolvedChapter,
        questionFormat: m.questionFormat || null,
        category: m.category,
        marksLost: lostVal,
        note: m.note.trim(),
      });
    }

    const totalLoggedMarks = resolvedMistakes.reduce(
      (sum, m) => sum + Number(m.marksLost),
      0
    );
    if (totalLoggedMarks > numericMax - numericScored + 0.001) {
      setFormError(
        'Total marks lost in the mistake log cannot exceed total marks lost in the test.'
      );
      return;
    }

    const finalChaptersTested = deduplicateChapters(
      [
        ...normalizedChaptersTested,
        ...resolvedMistakes.map((item) => item.chapter),
      ],
      catalogueChapters
    );

    setSubmitting(true);
    try {
      const payload = {
        title: title.trim(),
        subject,
        type,
        date,
        marksScored: numericScored,
        maxMarks: numericMax,
        durationMins: durationMins !== '' ? Number(durationMins) : null,
        chaptersTested: finalChaptersTested,
        mistakes: resolvedMistakes,
        takeaway: takeaway.trim(),
      };

      if (isEditMode) {
        await updateTest(testId, payload);
        navigate(`/app/tests/${testId}`);
      } else {
        const created = await addTest(payload);
        navigate(`/app/tests/${created.id}`);
      }
    } catch (err) {
      setFormError(err?.message || 'Unable to save test.');
    } finally {
      setSubmitting(false);
    }
  };

  if (isEditMode && loadingTests) {
    return (
      <div className="bg-surface border border-border rounded-[12px] p-10 text-center space-y-2">
        <p className="text-sm font-medium text-ink">Loading saved test details...</p>
      </div>
    );
  }

  if (isEditMode && !loadingTests && !existingTest) {
    return (
      <div className="bg-surface border border-border rounded-[12px] p-10 text-center space-y-4">
        <h1 className="font-display text-xl font-bold text-ink">
          Test record not found
        </h1>
        <p className="text-sm text-ink-muted max-w-md mx-auto">
          The requested assessment could not be loaded for editing.
        </p>
        <Link
          to="/app/tests"
          className="inline-flex items-center px-4 py-2 rounded-lg bg-forest text-on-forest text-sm font-semibold hover:bg-forest-hover"
        >
          Back to Tests
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Breadcrumb & Header */}
      <header className="space-y-3 border-b border-border pb-5">
        <Link
          to={isEditMode ? `/app/tests/${testId}` : '/app/tests'}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{isEditMode ? 'Back to Analysis' : 'Back to Tests'}</span>
        </Link>

        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink">
            {isEditMode ? 'Edit Test' : 'Add a Test'}
          </h1>
          <p className="text-sm text-ink-muted">
            {user
              ? `Class ${activeProfile?.classLevel} ${activeProfile?.board || 'CBSE'} · Required fields are marked with *.`
              : 'Record your score, chapters covered, and optional mistakes.'}
          </p>
        </div>
      </header>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
      >
        {/* Left Form Column */}
        <div className="lg:col-span-8 space-y-6">
          {/* A. Test Details */}
          <section className="bg-surface border border-border rounded-[12px] p-5 sm:p-6 space-y-4">
            <h2 className="font-display text-base font-semibold text-ink">
              A. Test Details
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2 space-y-1.5">
                <label htmlFor="test-title" className="block text-sm font-medium text-ink">
                  Test title <span className="text-coral">*</span>
                </label>
                <input
                  id="test-title"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Unit Test 3 — Ray Optics & Wave Optics"
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-lg border border-border bg-canvas text-sm text-ink placeholder:text-ink-subtle focus:border-forest focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="test-subject" className="block text-sm font-medium text-ink">
                    Subject <span className="text-coral">*</span>
                  </label>
                  <Link
                    to="/app/profile"
                    className="text-xs font-medium text-forest-ink hover:underline"
                  >
                    Edit subjects
                  </Link>
                </div>
                <select
                  id="test-subject"
                  required
                  value={subject}
                  onChange={(e) => handleSubjectChange(e.target.value)}
                  className={`w-full min-h-[42px] px-3.5 py-2 rounded-lg border border-border bg-canvas text-sm focus:border-forest focus:outline-none ${
                    subject ? 'text-ink' : 'text-ink-subtle'
                  }`}
                >
                  <option value="">Select subject</option>
                  {selectableSubjects.map((opt) => (
                    <option key={opt} value={opt} className="text-ink">
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="test-type" className="block text-sm font-medium text-ink">
                  Test type <span className="text-coral">*</span>
                </label>
                <select
                  id="test-type"
                  required
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                  className={`w-full min-h-[42px] px-3.5 py-2 rounded-lg border border-border bg-canvas text-sm focus:border-forest focus:outline-none ${
                    type ? 'text-ink' : 'text-ink-subtle'
                  }`}
                >
                  <option value="">Select assessment type</option>
                  {TEST_TYPES.map((opt) => (
                    <option key={opt} value={opt} className="text-ink">
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2 space-y-1.5">
                <label htmlFor="test-date" className="block text-sm font-medium text-ink">
                  Date <span className="text-coral">*</span>
                </label>
                <input
                  id="test-date"
                  type="date"
                  required
                  max={todayLocalDate}
                  value={date}
                  aria-invalid={Boolean(dateError)}
                  onChange={(e) => handleDateChange(e.target.value)}
                  onBlur={() => setDateError(validateTestDate(date))}
                  className={`w-full sm:max-w-xs min-h-[42px] px-3.5 py-2 rounded-lg border bg-canvas text-sm tabular-nums focus:outline-none ${
                    dateError
                      ? 'border-coral focus:border-coral text-ink'
                      : `border-border focus:border-forest ${
                          date ? 'text-ink' : 'text-ink-subtle'
                        }`
                  }`}
                />
                {dateError && (
                  <p role="alert" className="text-xs text-coral font-medium">
                    {dateError}
                  </p>
                )}
              </div>
            </div>
          </section>

          {/* B. Test Result */}
          <section className="bg-surface border border-border rounded-[12px] p-5 sm:p-6 space-y-5">
            <h2 className="font-display text-base font-semibold text-ink">
              B. Test Result
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="marks-scored" className="block text-sm font-medium text-ink">
                  Marks scored <span className="text-coral">*</span>
                </label>
                <input
                  id="marks-scored"
                  type="number"
                  required
                  min="0"
                  step="0.5"
                  value={marksScored}
                  onChange={(e) => setMarksScored(e.target.value)}
                  placeholder="e.g., 58"
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-lg border border-border bg-canvas text-sm text-ink placeholder:text-ink-subtle tabular-nums focus:border-forest focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="max-marks" className="block text-sm font-medium text-ink">
                  Maximum marks <span className="text-coral">*</span>
                </label>
                <input
                  id="max-marks"
                  type="number"
                  required
                  min="1"
                  step="0.5"
                  value={maxMarks}
                  onChange={(e) => setMaxMarks(e.target.value)}
                  placeholder="e.g., 70"
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-lg border border-border bg-canvas text-sm text-ink placeholder:text-ink-subtle tabular-nums focus:border-forest focus:outline-none"
                />
              </div>
            </div>

            <div className="pt-4 border-t border-border space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-medium text-ink">
                  Chapters covered <span className="text-coral">*</span>
                </span>
                {chaptersTested.length > 0 && (
                  <span className="text-xs font-semibold text-forest-ink tabular-nums">
                    {chaptersTested.length}{' '}
                    {chaptersTested.length === 1 ? 'chapter' : 'chapters'} selected
                  </span>
                )}
              </div>

              {!subject ? (
                <p className="px-4 py-3 rounded-lg bg-surface-subtle border border-border text-xs text-ink-muted">
                  Select a subject above to choose chapters covered in this test.
                </p>
              ) : (
                <div className="space-y-3">
                  <div
                    role="group"
                    aria-label="Chapters covered in this test"
                    className="flex flex-wrap gap-2"
                  >
                    {availableChaptersForSelection.map((chapter) => {
                      const selected = selectedChapterKeys.has(
                        chapter.toLowerCase()
                      );
                      return (
                        <button
                          key={chapter}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => toggleChapterCovered(chapter)}
                          className={`inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg border text-xs font-medium text-left whitespace-normal break-words transition-colors cursor-pointer ${
                            selected
                              ? 'bg-forest text-on-forest border-forest'
                              : 'bg-canvas text-ink border-border hover:bg-surface-subtle'
                          }`}
                        >
                          {selected && (
                            <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          )}
                          <span>{chapter}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Add custom chapter */}
                  <div className="flex flex-col sm:flex-row gap-2 pt-1">
                    <input
                      id="custom-chapter-input"
                      type="text"
                      value={customChapterInput}
                      onChange={(e) => {
                        setCustomChapterInput(e.target.value);
                        if (chapterInputNotice) setChapterInputNotice('');
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddCustomChapter();
                        }
                      }}
                      placeholder="Add custom chapter if not listed"
                      aria-label="Custom chapter name"
                      className="flex-1 min-h-[40px] px-3.5 py-1.5 rounded-lg border border-border bg-canvas text-sm text-ink placeholder:text-ink-subtle focus:border-forest focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleAddCustomChapter}
                      className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-4 py-1.5 rounded-lg border border-border bg-surface-subtle hover:bg-sage text-xs font-semibold text-ink transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Add chapter</span>
                    </button>
                  </div>
                  {chapterInputNotice && (
                    <p className="text-xs text-amber">{chapterInputNotice}</p>
                  )}
                </div>
              )}
            </div>
          </section>

          {/* C. Mistake Log */}
          <section className="bg-surface border border-border rounded-[12px] p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-semibold text-ink">
                  C. Mistake Log <span className="text-xs font-normal text-ink-muted">(optional)</span>
                </h2>
                <p className="text-xs text-ink-muted">
                  Break down lost marks by question, chapter, and mistake cause.
                </p>
              </div>
              <button
                type="button"
                onClick={addMistakeRow}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-1.5 rounded-lg border border-border bg-surface-subtle hover:bg-sage text-xs font-semibold text-ink transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Add mistake</span>
              </button>
            </div>

            {showMistakeReminder && (
              <div
                role="status"
                className="flex items-start gap-2.5 p-3.5 rounded-lg bg-sage/70 border border-border-sage text-xs text-ink"
              >
                <Info className="w-4 h-4 text-forest-ink shrink-0 mt-0.5" aria-hidden="true" />
                <p className="leading-relaxed">
                  You lost <span className="font-semibold tabular-nums">{totalLost}</span>{' '}
                  {totalLost === 1 ? 'mark' : 'marks'} in this test. Logging missed questions helps surface weak chapters, or you can save directly without entries.
                </p>
              </div>
            )}

            <div className="divide-y divide-border">
              {mistakes.map((entry, idx) => {
                const isCustom = entry.chapter === CUSTOM_CHAPTER_VALUE;

                return (
                  <div key={entry.id} className="py-4 first:pt-0 last:pb-0 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-forest-ink tabular-nums">
                        Mistake #{idx + 1}
                      </span>
                      {mistakes.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeMistakeRow(entry.id)}
                          className="inline-flex items-center gap-1 min-h-[34px] px-2 text-xs text-ink-muted hover:text-coral cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Remove</span>
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                      <div className="sm:col-span-3 space-y-1">
                        <label className="block text-xs font-medium text-ink-muted">
                          Question #
                        </label>
                        <input
                          type="text"
                          value={entry.questionNo}
                          onChange={(e) =>
                            updateMistake(entry.id, 'questionNo', e.target.value)
                          }
                          placeholder="e.g., Q14"
                          className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border border-border bg-canvas text-sm text-ink placeholder:text-ink-subtle tabular-nums focus:border-forest focus:outline-none"
                        />
                      </div>

                      <div className="sm:col-span-5 space-y-1">
                        <label className="block text-xs font-medium text-ink-muted">
                          Chapter
                        </label>
                        <select
                          value={entry.chapter}
                          onChange={(e) =>
                            updateMistake(entry.id, 'chapter', e.target.value)
                          }
                          className={`w-full min-h-[40px] px-3 py-1.5 rounded-lg border border-border bg-canvas text-sm focus:border-forest focus:outline-none ${
                            entry.chapter ? 'text-ink' : 'text-ink-subtle'
                          }`}
                        >
                          <option value="">
                            {chaptersTested.length
                              ? 'Select covered chapter'
                              : subject
                              ? 'Select chapters above or custom'
                              : 'Select subject first'}
                          </option>
                          {chaptersTested.map((chap) => (
                            <option key={chap} value={chap} className="text-ink">
                              {chap}
                            </option>
                          ))}
                          <option value={CUSTOM_CHAPTER_VALUE} className="text-ink">
                            Other / Custom chapter...
                          </option>
                        </select>
                      </div>

                      <div className="sm:col-span-4 space-y-1">
                        <label className="block text-xs font-medium text-ink-muted">
                          Marks lost
                        </label>
                        <input
                          type="number"
                          min="0.5"
                          step="0.5"
                          value={entry.marksLost}
                          onChange={(e) =>
                            updateMistake(entry.id, 'marksLost', e.target.value)
                          }
                          placeholder="e.g., 2"
                          className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border border-border bg-canvas text-sm text-ink placeholder:text-ink-subtle tabular-nums focus:border-forest focus:outline-none"
                        />
                      </div>

                      {isCustom && (
                        <div className="sm:col-span-12 space-y-1">
                          <label className="block text-xs font-medium text-ink-muted">
                            Custom chapter name
                          </label>
                          <input
                            type="text"
                            value={entry.customChapter}
                            onChange={(e) =>
                              updateMistake(entry.id, 'customChapter', e.target.value)
                            }
                            placeholder="Enter chapter name"
                            className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border border-border bg-canvas text-sm text-ink placeholder:text-ink-subtle focus:border-forest focus:outline-none"
                          />
                        </div>
                      )}

                      <div className="sm:col-span-6 space-y-1">
                        <label className="block text-xs font-medium text-ink-muted">
                          Mistake category
                        </label>
                        <select
                          value={entry.category}
                          onChange={(e) =>
                            updateMistake(entry.id, 'category', e.target.value)
                          }
                          className={`w-full min-h-[40px] px-3 py-1.5 rounded-lg border border-border bg-canvas text-sm focus:border-forest focus:outline-none ${
                            entry.category ? 'text-ink' : 'text-ink-subtle'
                          }`}
                        >
                          <option value="">Select mistake category</option>
                          {MISTAKE_CATEGORIES.map((cat) => (
                            <option key={cat} value={cat} className="text-ink">
                              {cat}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="sm:col-span-6 space-y-1">
                        <label className="block text-xs font-medium text-ink-muted">
                          Question format (optional)
                        </label>
                        <select
                          value={entry.questionFormat}
                          onChange={(e) =>
                            updateMistake(entry.id, 'questionFormat', e.target.value)
                          }
                          className={`w-full min-h-[40px] px-3 py-1.5 rounded-lg border border-border bg-canvas text-sm focus:border-forest focus:outline-none ${
                            entry.questionFormat ? 'text-ink' : 'text-ink-subtle'
                          }`}
                        >
                          <option value="">Optional format</option>
                          {QUESTION_FORMATS.map((fmt) => (
                            <option key={fmt} value={fmt} className="text-ink">
                              {fmt}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="sm:col-span-12 space-y-1">
                        <label className="block text-xs font-medium text-ink-muted">
                          Note (optional)
                        </label>
                        <input
                          type="text"
                          value={entry.note}
                          onChange={(e) => updateMistake(entry.id, 'note', e.target.value)}
                          placeholder="e.g., Forgot sign convention or misread a boundary condition"
                          className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border border-border bg-canvas text-sm text-ink placeholder:text-ink-subtle focus:border-forest focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* D. Additional Details (collapsible & optional) */}
          <section className="bg-surface border border-border rounded-[12px] overflow-hidden">
            <button
              type="button"
              id="additional-details-toggle"
              aria-expanded={showAdditionalDetails}
              aria-controls="additional-details-panel"
              onClick={() => setShowAdditionalDetails((prev) => !prev)}
              className="w-full px-5 sm:px-6 py-4 flex items-center justify-between gap-3 text-left hover:bg-surface-subtle/60 transition-colors cursor-pointer"
            >
              <div className="space-y-0.5 min-w-0">
                <h2 className="font-display text-base font-semibold text-ink">
                  D. Additional Details{' '}
                  <span className="text-xs font-normal text-ink-muted">(optional)</span>
                </h2>
                <p className="text-xs text-ink-muted">
                  Duration and general reflection / takeaway
                </p>
              </div>
              <ChevronDown
                className={`w-4 h-4 text-ink-muted shrink-0 transition-transform duration-150 ${
                  showAdditionalDetails ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            {showAdditionalDetails && (
              <div
                id="additional-details-panel"
                role="region"
                aria-labelledby="additional-details-toggle"
                className="px-5 sm:px-6 pb-5 pt-4 border-t border-border space-y-4"
              >
                <div className="space-y-1.5">
                  <label htmlFor="test-duration" className="block text-sm font-medium text-ink">
                    Duration (minutes, optional)
                  </label>
                  <input
                    id="test-duration"
                    type="number"
                    min="1"
                    max="600"
                    value={durationMins}
                    onChange={(e) => setDurationMins(e.target.value)}
                    placeholder="e.g., 180"
                    className="w-full sm:max-w-xs min-h-[42px] px-3.5 py-2 rounded-lg border border-border bg-canvas text-sm text-ink placeholder:text-ink-subtle tabular-nums focus:border-forest focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="test-takeaway" className="block text-sm font-medium text-ink">
                    General reflection / takeaway (optional)
                  </label>
                  <textarea
                    id="test-takeaway"
                    rows={3}
                    value={takeaway}
                    onChange={(e) => setTakeaway(e.target.value)}
                    placeholder="Write one concrete adjustment for your next test in this subject..."
                    className="w-full px-3.5 py-2.5 rounded-lg border border-border bg-canvas text-sm text-ink placeholder:text-ink-subtle focus:border-forest focus:outline-none"
                  />
                </div>
              </div>
            )}
          </section>
        </div>

        {/* Right Summary Panel */}
        <aside className="lg:col-span-4 space-y-4 lg:sticky lg:top-8">
          <div className="bg-sage border border-border-sage rounded-[12px] p-5 sm:p-6 space-y-5">
            <h2 className="font-display text-base font-semibold text-ink">
              Live Test Summary
            </h2>

            <dl className="space-y-3 text-sm">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-ink-muted">Chapters covered</dt>
                <dd className="font-semibold text-ink tabular-nums">
                  {chaptersTested.length > 0 ? `${chaptersTested.length} selected` : '—'}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-ink-muted">Score</dt>
                <dd className="font-semibold text-ink tabular-nums">
                  {marksValidForSummary ? `${numericScored} / ${numericMax}` : '—'}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-ink-muted">Accuracy</dt>
                <dd className="font-semibold text-forest-ink tabular-nums">
                  {accuracyPreview !== null ? `${accuracyPreview}%` : '—'}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-ink-muted">Total marks lost</dt>
                <dd className="font-semibold text-ink tabular-nums">
                  {totalLost !== null ? totalLost : '—'}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2 border-t border-border-sage pt-3">
                <dt className="text-ink-muted">Marks logged</dt>
                <dd className="font-semibold text-amber tabular-nums">
                  {loggedMistakeMarks > 0 ? loggedMistakeMarks : '—'}
                </dd>
              </div>
            </dl>

            {formError && (
              <p
                role="alert"
                className="p-3 rounded-lg bg-coral-soft border border-coral/30 text-xs text-coral font-medium"
              >
                {formError}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-lg bg-forest hover:bg-forest-hover text-on-forest text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
            >
              {submitting
                ? 'Saving...'
                : isEditMode
                ? 'Save Changes & View Analysis'
                : 'Save & View Analysis'}
            </button>
          </div>
        </aside>
      </form>
    </div>
  );
}
