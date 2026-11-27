import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTests } from '../context/TestsContext';
import {
  MISTAKE_CATEGORIES,
  SUBJECT_OPTIONS,
  TEST_TYPES,
} from '../data/sampleTests';

function createEmptyMistake(index) {
  return {
    id: `entry-${Date.now()}-${index}`,
    questionNo: `Q${String(index + 1).padStart(2, '0')}`,
    chapter: '',
    category: MISTAKE_CATEGORIES[0],
    marksLost: 2,
    note: '',
  };
}

export default function AddTestPage() {
  const navigate = useNavigate();
  const { addTest } = useTests();

  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('Physics');
  const [type, setType] = useState('Unit Test');
  const [date, setDate] = useState('2026-11-27');
  const [marksScored, setMarksScored] = useState('56');
  const [maxMarks, setMaxMarks] = useState('70');
  const [durationMins, setDurationMins] = useState('180');
  const [takeaway, setTakeaway] = useState('');
  const [mistakes, setMistakes] = useState([createEmptyMistake(0)]);
  const [formError, setFormError] = useState('');

  const numericScored = Number(marksScored) || 0;
  const numericMax = Number(maxMarks) || 0;
  const accuracyPreview =
    numericMax > 0 ? Math.round((numericScored / numericMax) * 1000) / 10 : 0;
  const totalLost = Math.max(0, numericMax - numericScored);
  const loggedMistakeMarks = mistakes.reduce(
    (sum, m) => sum + (Number(m.marksLost) || 0),
    0
  );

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

  const handleSubmit = (e) => {
    e.preventDefault();
    setFormError('');

    if (!title.trim()) {
      setFormError('Please enter a title for this test.');
      return;
    }
    if (numericMax <= 0 || numericScored < 0 || numericScored > numericMax) {
      setFormError('Marks scored must be between 0 and maximum marks.');
      return;
    }

    const cleanedMistakes = mistakes
      .filter((m) => m.chapter.trim() || m.note.trim())
      .map((m, idx) => ({
        id: m.id,
        questionNo: m.questionNo.trim() || `Q${idx + 1}`,
        chapter: m.chapter.trim() || 'General',
        category: m.category,
        marksLost: Math.max(0.5, Number(m.marksLost) || 1),
        note: m.note.trim() || 'Logged for review.',
      }));

    const created = addTest({
      title: title.trim(),
      subject,
      type,
      date,
      marksScored: numericScored,
      maxMarks: numericMax,
      durationMins: Math.max(15, Number(durationMins) || 60),
      mistakes: cleanedMistakes,
      takeaway:
        takeaway.trim() ||
        'Review the logged error categories and re-solve missed problems without looking at the solution.',
    });

    navigate(`/app/tests/${created.id}`);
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
            Log your score and categorize missed questions to spot recurring mistake patterns.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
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
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Unit Test 5 — Magnetic Effects & Matter"
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-lg border border-border bg-canvas text-sm text-ink placeholder:text-ink-subtle focus:border-forest focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="test-subject" className="block text-sm font-medium text-ink">
                  Subject
                </label>
                <select
                  id="test-subject"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-lg border border-border bg-canvas text-sm text-ink focus:border-forest focus:outline-none"
                >
                  {SUBJECT_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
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
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-lg border border-border bg-canvas text-sm text-ink focus:border-forest focus:outline-none"
                >
                  {TEST_TYPES.map((opt) => (
                    <option key={opt} value={opt}>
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
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-lg border border-border bg-canvas text-sm text-ink tabular-nums focus:border-forest focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="test-duration" className="block text-sm font-medium text-ink">
                  Duration (minutes)
                </label>
                <input
                  id="test-duration"
                  type="number"
                  min="10"
                  max="360"
                  value={durationMins}
                  onChange={(e) => setDurationMins(e.target.value)}
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-lg border border-border bg-canvas text-sm text-ink tabular-nums focus:border-forest focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="marks-scored" className="block text-sm font-medium text-ink">
                  Marks scored
                </label>
                <input
                  id="marks-scored"
                  type="number"
                  min="0"
                  step="0.5"
                  value={marksScored}
                  onChange={(e) => setMarksScored(e.target.value)}
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-lg border border-border bg-canvas text-sm text-ink tabular-nums focus:border-forest focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="max-marks" className="block text-sm font-medium text-ink">
                  Maximum marks
                </label>
                <input
                  id="max-marks"
                  type="number"
                  min="1"
                  step="1"
                  value={maxMarks}
                  onChange={(e) => setMaxMarks(e.target.value)}
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-lg border border-border bg-canvas text-sm text-ink tabular-nums focus:border-forest focus:outline-none"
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
                  Break down lost marks by chapter and mistake cause.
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
                        placeholder="Q14"
                        className="w-full min-h-[38px] px-3 py-1.5 rounded-lg border border-border bg-canvas text-sm text-ink tabular-nums focus:border-forest focus:outline-none"
                      />
                    </div>

                    <div className="sm:col-span-4 space-y-1">
                      <label className="block text-xs font-medium text-ink-muted">
                        Chapter / Topic
                      </label>
                      <input
                        type="text"
                        value={entry.chapter}
                        onChange={(e) =>
                          updateMistake(entry.id, 'chapter', e.target.value)
                        }
                        placeholder="e.g., Ray Optics"
                        className="w-full min-h-[38px] px-3 py-1.5 rounded-lg border border-border bg-canvas text-sm text-ink focus:border-forest focus:outline-none"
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
                        className="w-full min-h-[38px] px-3 py-1.5 rounded-lg border border-border bg-canvas text-sm text-ink focus:border-forest focus:outline-none"
                      >
                        {MISTAKE_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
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
                        className="w-full min-h-[38px] px-3 py-1.5 rounded-lg border border-border bg-canvas text-sm text-ink tabular-nums focus:border-forest focus:outline-none"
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
                        placeholder="e.g., Forgot sign convention for diverging lens focal length"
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
                  {numericScored} / {numericMax}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-ink-muted">Accuracy</dt>
                <dd className="font-semibold text-forest-ink tabular-nums">
                  {accuracyPreview}%
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-ink-muted">Total marks lost</dt>
                <dd className="font-semibold text-ink tabular-nums">{totalLost}</dd>
              </div>
              <div className="flex items-center justify-between border-t border-border-sage pt-3">
                <dt className="text-ink-muted">Marks logged below</dt>
                <dd className="font-semibold text-amber tabular-nums">
                  {loggedMistakeMarks}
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
              className="w-full min-h-[44px] px-4 py-2.5 rounded-lg bg-forest hover:bg-forest-hover text-on-forest text-sm font-semibold transition-colors cursor-pointer"
            >
              Save & View Analysis
            </button>
          </div>
        </aside>
      </form>
    </div>
  );
}
