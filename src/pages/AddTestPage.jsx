import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useProfile } from '../context/ProfileContext';
import { useTests } from '../context/TestsContext';
import { MISTAKE_CATEGORIES, TEST_TYPES } from '../data/sampleTests';
import { getChaptersForSubject } from '../data/subjectCatalogue';

function createEmptyMistake(index) {
  return {
    id: `entry-${Date.now()}-${index}`,
    questionNo: '',
    chapter: '',
    category: '',
    marksLost: '',
    note: '',
  };
}

function isMistakeRowEmpty(entry) {
  return (
    !entry.questionNo.trim() &&
    !entry.chapter.trim() &&
    !entry.category &&
    entry.marksLost === '' &&
    !entry.note.trim()
  );
}

export default function AddTestPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { activeProfile } = useProfile();
  const { addTest } = useTests();

  const profileSubjects = useMemo(
    () => (activeProfile?.subjects?.length ? activeProfile.subjects : []),
    [activeProfile?.subjects]
  );

  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [type, setType] = useState('');
  const [date, setDate] = useState('');
  const [marksScored, setMarksScored] = useState('');
  const [maxMarks, setMaxMarks] = useState('');
  const [durationMins, setDurationMins] = useState('');
  const [takeaway, setTakeaway] = useState('');
  const [mistakes, setMistakes] = useState([createEmptyMistake(0)]);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // If the student updates their profile and removes the currently chosen subject, reset to unselected
  useEffect(() => {
    if (subject && !profileSubjects.includes(subject)) {
      setSubject('');
    }
  }, [profileSubjects, subject]);

  const suggestedChapters = useMemo(() => {
    if (!subject) return [];
    return getChaptersForSubject(subject, activeProfile?.classLevel);
  }, [subject, activeProfile?.classLevel]);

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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!title.trim()) {
      setFormError('Please enter an assessment title.');
      return;
    }
    if (!subject) {
      setFormError('Please select a subject from your academic profile.');
      return;
    }
    if (!type) {
      setFormError('Please select an assessment type.');
      return;
    }
    if (!date) {
      setFormError('Please select the date the assessment was taken.');
      return;
    }
    if (!hasScoredValue || !Number.isFinite(numericScored) || numericScored < 0) {
      setFormError('Please enter valid marks obtained (0 or greater).');
      return;
    }
    if (!hasMaxValue || !Number.isFinite(numericMax) || numericMax <= 0) {
      setFormError('Please enter valid maximum marks greater than 0.');
      return;
    }
    if (numericScored > numericMax) {
      setFormError('Marks obtained cannot exceed maximum marks.');
      return;
    }
    if (
      durationMins !== '' &&
      (!Number.isFinite(Number(durationMins)) || Number(durationMins) <= 0)
    ) {
      setFormError('Duration must be a positive number of minutes.');
      return;
    }

    const nonEmptyMistakes = mistakes.filter((m) => !isMistakeRowEmpty(m));
    for (let i = 0; i < nonEmptyMistakes.length; i += 1) {
      const m = nonEmptyMistakes[i];
      if (!m.chapter.trim()) {
        setFormError(`Please enter a chapter or topic for Mistake #${i + 1}.`);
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
    }

    const totalLoggedMarks = nonEmptyMistakes.reduce(
      (sum, m) => sum + Number(m.marksLost),
      0
    );
    if (totalLoggedMarks > numericMax - numericScored + 0.001) {
      setFormError(
        'Total marks lost in the mistake log cannot exceed total marks lost in the test.'
      );
      return;
    }

    const cleanedMistakes = nonEmptyMistakes.map((m, idx) => ({
      id: m.id,
      questionNo: m.questionNo.trim() || `Q${idx + 1}`,
      chapter: m.chapter.trim(),
      category: m.category,
      marksLost: Number(m.marksLost),
      note: m.note.trim() || 'Logged for review.',
    }));

    setSubmitting(true);
    try {
      const created = await addTest({
        title: title.trim(),
        subject,
        type,
        date,
        marksScored: numericScored,
        maxMarks: numericMax,
        durationMins: durationMins !== '' ? Number(durationMins) : null,
        mistakes: cleanedMistakes,
        takeaway:
          takeaway.trim() ||
          'Review the logged error categories and re-solve missed problems without looking at the solution.',
      });

      navigate(`/app/tests/${created.id}`);
    } catch (err) {
      setFormError(err?.message || 'Unable to save test.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Breadcrumb & Header */}
      <div className="space-y-3 border-b border-border pb-6">
        <Link
          to="/app/tests"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Back to Tests</span>
        </Link>

        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink">
            Add a Test
          </h1>
          <p className="text-sm text-ink-muted">
            {user
              ? `Subjects and chapters follow your Class ${activeProfile?.classLevel} ${activeProfile?.board || 'CBSE'} profile.`
              : 'Log your score and categorize missed questions to spot recurring mistake patterns.'}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} noValidate className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Form Column */}
        <div className="lg:col-span-8 space-y-6">
          {/* Test Details */}
          <section className="bg-surface border border-border rounded-[12px] p-6 space-y-5">
            <h2 className="font-display text-base font-semibold text-ink">
              Test Details
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2 space-y-1.5">
                <label htmlFor="test-title" className="block text-sm font-medium text-ink">
                  Assessment title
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
                    Subject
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
                  onChange={(e) => setSubject(e.target.value)}
                  className={`w-full min-h-[42px] px-3.5 py-2 rounded-lg border border-border bg-canvas text-sm focus:border-forest focus:outline-none ${
                    subject ? 'text-ink' : 'text-ink-subtle'
                  }`}
                >
                  <option value="">Select subject</option>
                  {profileSubjects.map((opt) => (
                    <option key={opt} value={opt} className="text-ink">
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="test-type" className="block text-sm font-medium text-ink">
                  Assessment type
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

              <div className="space-y-1.5">
                <label htmlFor="test-date" className="block text-sm font-medium text-ink">
                  Date taken
                </label>
                <input
                  id="test-date"
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className={`w-full min-h-[42px] px-3.5 py-2 rounded-lg border border-border bg-canvas text-sm tabular-nums focus:border-forest focus:outline-none ${
                    date ? 'text-ink' : 'text-ink-subtle'
                  }`}
                />
              </div>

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
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-lg border border-border bg-canvas text-sm text-ink placeholder:text-ink-subtle tabular-nums focus:border-forest focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="marks-scored" className="block text-sm font-medium text-ink">
                  Marks obtained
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
                  Maximum marks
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
          </section>

          {/* Mistake Entries */}
          <section className="bg-surface border border-border rounded-[12px] p-6 space-y-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-base font-semibold text-ink">
                  Mistake Log
                </h2>
                <p className="text-xs text-ink-muted">
                  Optionally break down lost marks by chapter and mistake cause.
                </p>
              </div>
              <button
                type="button"
                onClick={addMistakeRow}
                className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg border border-border bg-surface-subtle hover:bg-sage text-xs font-semibold text-ink transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Add question</span>
              </button>
            </div>

            <datalist id="profile-chapter-suggestions">
              {suggestedChapters.map((chap) => (
                <option key={chap} value={chap} />
              ))}
            </datalist>

            <div className="divide-y divide-border">
              {mistakes.map((entry, idx) => (
                <div key={entry.id} className="py-4 first:pt-0 last:pb-0 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-forest-ink tabular-nums">
                      Mistake #{idx + 1}
                    </span>
                    {mistakes.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeMistakeRow(entry.id)}
                        className="inline-flex items-center gap-1 text-xs text-ink-muted hover:text-coral cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Remove</span>
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                    <div className="sm:col-span-2 space-y-1">
                      <label className="block text-xs font-medium text-ink-muted">
                        Question
                      </label>
                      <input
                        type="text"
                        value={entry.questionNo}
                        onChange={(e) =>
                          updateMistake(entry.id, 'questionNo', e.target.value)
                        }
                        placeholder="e.g., Q14"
                        className="w-full min-h-[38px] px-3 py-1.5 rounded-lg border border-border bg-canvas text-sm text-ink placeholder:text-ink-subtle tabular-nums focus:border-forest focus:outline-none"
                      />
                    </div>

                    <div className="sm:col-span-4 space-y-1">
                      <label className="block text-xs font-medium text-ink-muted">
                        Chapter / Topic
                      </label>
                      <input
                        type="text"
                        list="profile-chapter-suggestions"
                        value={entry.chapter}
                        onChange={(e) =>
                          updateMistake(entry.id, 'chapter', e.target.value)
                        }
                        placeholder={
                          subject
                            ? 'Select or type chapter'
                            : 'Select subject first'
                        }
                        className="w-full min-h-[38px] px-3 py-1.5 rounded-lg border border-border bg-canvas text-sm text-ink placeholder:text-ink-subtle focus:border-forest focus:outline-none"
                      />
                    </div>

                    <div className="sm:col-span-4 space-y-1">
                      <label className="block text-xs font-medium text-ink-muted">
                        Mistake Category
                      </label>
                      <select
                        value={entry.category}
                        onChange={(e) =>
                          updateMistake(entry.id, 'category', e.target.value)
                        }
                        className={`w-full min-h-[38px] px-3 py-1.5 rounded-lg border border-border bg-canvas text-sm focus:border-forest focus:outline-none ${
                          entry.category ? 'text-ink' : 'text-ink-subtle'
                        }`}
                      >
                        <option value="">Select mistake type</option>
                        {MISTAKE_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat} className="text-ink">
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-2 space-y-1">
                      <label className="block text-xs font-medium text-ink-muted">
                        Marks Lost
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
                        className="w-full min-h-[38px] px-3 py-1.5 rounded-lg border border-border bg-canvas text-sm text-ink placeholder:text-ink-subtle tabular-nums focus:border-forest focus:outline-none"
                      />
                    </div>

                    <div className="sm:col-span-12 space-y-1">
                      <label className="block text-xs font-medium text-ink-muted">
                        What happened?
                      </label>
                      <input
                        type="text"
                        value={entry.note}
                        onChange={(e) => updateMistake(entry.id, 'note', e.target.value)}
                        placeholder="e.g., Forgot sign convention or misread a boundary condition"
                        className="w-full min-h-[38px] px-3 py-1.5 rounded-lg border border-border bg-canvas text-sm text-ink placeholder:text-ink-subtle focus:border-forest focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Reflection Note */}
          <section className="bg-surface border border-border rounded-[12px] p-6 space-y-3">
            <label
              htmlFor="test-takeaway"
              className="block font-display text-base font-semibold text-ink"
            >
              Course Correction Note
            </label>
            <textarea
              id="test-takeaway"
              rows={3}
              value={takeaway}
              onChange={(e) => setTakeaway(e.target.value)}
              placeholder="Write one concrete adjustment for your next test in this subject..."
              className="w-full px-3.5 py-2.5 rounded-lg border border-border bg-canvas text-sm text-ink placeholder:text-ink-subtle focus:border-forest focus:outline-none"
            />
          </section>
        </div>

        {/* Right Summary Panel */}
        <aside className="lg:col-span-4 space-y-4 lg:sticky lg:top-8">
          <div className="bg-sage border border-border-sage rounded-[12px] p-6 space-y-5">
            <h2 className="font-display text-base font-semibold text-ink">
              Live Test Summary
            </h2>

            <dl className="space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <dt className="text-ink-muted">Score</dt>
                <dd className="font-semibold text-ink tabular-nums">
                  {marksValidForSummary ? `${numericScored} / ${numericMax}` : '—'}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-ink-muted">Accuracy</dt>
                <dd className="font-semibold text-forest-ink tabular-nums">
                  {accuracyPreview !== null ? `${accuracyPreview}%` : '—'}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-ink-muted">Total marks lost</dt>
                <dd className="font-semibold text-ink tabular-nums">
                  {totalLost !== null ? totalLost : '—'}
                </dd>
              </div>
              <div className="flex items-center justify-between border-t border-border-sage pt-3">
                <dt className="text-ink-muted">Marks logged below</dt>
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
              {submitting ? 'Saving...' : 'Save & View Analysis'}
            </button>
          </div>
        </aside>
      </form>
    </div>
  );
}
