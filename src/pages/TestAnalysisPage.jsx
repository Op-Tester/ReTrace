import { ArrowLeft, Compass, Pencil, Plus } from 'lucide-react';
import { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import MistakeCategoryLabel, { getCategoryMeta } from '../components/MistakeCategoryIndicator';
import { useTests } from '../context/TestsContext';
import {
  formatTestDate,
  getAccuracy,
  getDominantMistakeCategory,
  getRecoverableMarks,
  MISTAKE_CATEGORIES,
} from '../data/sampleTests';

function formatMarkValue(value) {
  const rounded = Math.round(Number(value || 0) * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

export default function TestAnalysisPage() {
  const { testId } = useParams();
  const { getTestById } = useTests();
  const test = getTestById(testId);

  const analysis = useMemo(() => {
    if (!test) return null;
    const maxMarks = Math.max(0, Number(test.maxMarks || 0));
    const marksScored = Math.max(0, Number(test.marksScored || 0));
    const accuracy = getAccuracy(test);
    const marksLost = Math.max(0, Math.round((maxMarks - marksScored) * 10) / 10);
    const lostShare = maxMarks > 0 ? Math.round((marksLost / maxMarks) * 1000) / 10 : 0;
    const scoredShare = maxMarks > 0 ? Math.round((marksScored / maxMarks) * 1000) / 10 : 0;
    const recoverable = getRecoverableMarks(test);
    const dominant = getDominantMistakeCategory(test);

    const categoryTotals = {};
    const chapterTotals = {};
    let categorizedMarks = 0;

    for (const mistake of test.mistakes || []) {
      const lost = Number(mistake.marksLost || 0);
      if (!Number.isFinite(lost) || lost <= 0) continue;
      categorizedMarks += lost;
      if (mistake.category) {
        categoryTotals[mistake.category] =
          (categoryTotals[mistake.category] || 0) + lost;
      }
      const chap = String(mistake.chapter || '').trim();
      if (chap) {
        chapterTotals[chap] = (chapterTotals[chap] || 0) + lost;
      }
    }

    const roundedCategorized = Math.round(categorizedMarks * 10) / 10;

    const breakdown = MISTAKE_CATEGORIES.map((category) => {
      const marks = Math.round((categoryTotals[category] || 0) * 10) / 10;
      const share = roundedCategorized
        ? Math.round((marks / roundedCategorized) * 100)
        : 0;
      return { category, marks, share };
    })
      .filter((entry) => entry.marks > 0)
      .sort((a, b) => b.marks - a.marks);

    const chapterBreakdown = Object.entries(chapterTotals)
      .map(([chapter, rawMarks]) => {
        const marks = Math.round(rawMarks * 10) / 10;
        const share = roundedCategorized
          ? Math.round((marks / roundedCategorized) * 100)
          : 0;
        return { chapter, marks, share };
      })
      .filter((entry) => entry.marks > 0)
      .sort((a, b) => b.marks - a.marks);

    const chaptersTested = Array.isArray(test.chaptersTested)
      ? test.chaptersTested.filter(Boolean)
      : [];
    const uncategorizedMarks = Math.max(
      0,
      Math.round((marksLost - roundedCategorized) * 10) / 10
    );

    // Pick the most informative comparative loss chart when >= 2 groups exist
    let lossChartMode = null;
    if (roundedCategorized > 0) {
      if (chapterBreakdown.length >= 2 && chapterBreakdown.length >= breakdown.length) {
        lossChartMode = 'chapter';
      } else if (breakdown.length >= 2) {
        lossChartMode = 'category';
      } else if (chapterBreakdown.length >= 2) {
        lossChartMode = 'chapter';
      }
    }

    return {
      maxMarks,
      marksScored,
      accuracy,
      marksLost,
      scoredShare,
      lostShare,
      recoverable,
      dominant,
      categorizedMarks: roundedCategorized,
      breakdown,
      chapterBreakdown,
      lossChartMode,
      chaptersTested,
      uncategorizedMarks,
    };
  }, [test]);

  if (!test || !analysis) {
    return (
      <div className="bg-surface border border-border rounded-[12px] p-10 text-center space-y-4">
        <h1 className="font-display text-xl font-bold text-ink">
          Test analysis not found
        </h1>
        <p className="text-sm text-ink-muted max-w-md mx-auto">
          The requested test record is not available in this session. Select a test from your archive or log a new one.
        </p>
        <div className="flex items-center justify-center gap-3 pt-2">
          <Link
            to="/app/tests"
            className="px-4 py-2 rounded-lg border border-border bg-surface-subtle text-sm font-semibold text-ink hover:bg-sage"
          >
            View all tests
          </Link>
          <Link
            to="/app/tests/new"
            className="px-4 py-2 rounded-lg bg-forest text-on-forest text-sm font-semibold hover:bg-forest-hover"
          >
            Add a Test
          </Link>
        </div>
      </div>
    );
  }

  const chartItems =
    analysis.lossChartMode === 'chapter'
      ? analysis.chapterBreakdown.map((item) => ({
          key: item.chapter,
          label: item.chapter,
          marks: item.marks,
          share: item.share,
          barStyle: 'bg-amber',
        }))
      : analysis.lossChartMode === 'category'
        ? analysis.breakdown.map((item) => ({
            key: item.category,
            label: item.category,
            marks: item.marks,
            share: item.share,
            barStyle: getCategoryMeta(item.category).barClass,
          }))
        : [];

  const maxChartMarks =
    chartItems.length > 0 ? Math.max(...chartItems.map((i) => i.marks)) : 0;

  return (
    <div className="space-y-8">
      {/* Header & Breadcrumb */}
      <header className="space-y-3 border-b border-border pb-6">
        <Link
          to="/app/tests"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Tests</span>
          <span aria-hidden="true">/</span>
          <span className="truncate max-w-[260px]">{test.subject}</span>
        </Link>

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink break-words">
              {test.title}
            </h1>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink-muted">
              <span>{test.subject}</span>
              <span aria-hidden="true">·</span>
              <span>{test.type}</span>
              <span aria-hidden="true">·</span>
              <span>{formatTestDate(test.date)}</span>
              {test.durationMins > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{test.durationMins} mins</span>
                </>
              )}
            </div>
            {analysis.chaptersTested.length > 0 && (
              <p className="text-xs text-ink-muted leading-relaxed">
                <span className="font-medium text-ink">Chapters covered:</span>{' '}
                {analysis.chaptersTested.join(' · ')}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Link
              to={`/app/tests/${test.id}/edit`}
              className="inline-flex items-center justify-center gap-2 min-h-[40px] px-4 py-2 rounded-lg border border-border bg-surface hover:bg-surface-subtle text-sm font-semibold text-ink transition-colors whitespace-nowrap shrink-0"
            >
              <Pencil className="w-4 h-4" aria-hidden="true" />
              <span>Edit test</span>
            </Link>
            <Link
              to="/app/tests/new"
              className="inline-flex items-center justify-center gap-2 min-h-[40px] px-4 py-2 rounded-lg border border-border bg-surface hover:bg-surface-subtle text-sm font-semibold text-ink transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Log another test</span>
            </Link>
          </div>
        </div>
      </header>

      {/* 4-Metric Summary Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-surface border border-border rounded-[12px] p-4 sm:p-5 space-y-1">
          <p className="text-xs font-medium text-ink-muted">Marks Scored</p>
          <p className="font-display text-xl sm:text-2xl font-bold text-ink tabular-nums">
            {test.marksScored} / {test.maxMarks}
          </p>
          <p className="text-xs text-ink-muted tabular-nums">
            {analysis.marksLost} marks lost
          </p>
        </div>

        <div className="bg-surface border border-border rounded-[12px] p-4 sm:p-5 space-y-1">
          <p className="text-xs font-medium text-ink-muted">Accuracy</p>
          <p className="font-display text-xl sm:text-2xl font-bold text-forest-ink tabular-nums">
            {analysis.accuracy}%
          </p>
          <p className="text-xs text-ink-muted">Raw score ratio</p>
        </div>

        <div className="bg-surface border border-border rounded-[12px] p-4 sm:p-5 space-y-1">
          <p className="text-xs font-medium text-ink-muted">Recoverable Marks</p>
          <p className="font-display text-xl sm:text-2xl font-bold text-amber tabular-nums">
            +{analysis.recoverable}
          </p>
          <p className="text-xs text-ink-muted">Avoidable non-concept slips</p>
        </div>

        <div className="bg-sage border border-border-sage rounded-[12px] p-4 sm:p-5 space-y-1">
          <p className="text-xs font-medium text-ink-muted">Primary Pattern</p>
          <p className="font-display text-base sm:text-lg font-bold text-ink truncate">
            {analysis.dominant}
          </p>
          <p className="text-xs text-ink-muted tabular-nums">
            {(test.mistakes || []).length}{' '}
            {(test.mistakes || []).length === 1 ? 'question' : 'questions'} logged
          </p>
        </div>
      </section>

      {/* Performance Graphs */}
      {analysis.maxMarks > 0 && (
        <section
          aria-label="Test performance graphs"
          className={`grid grid-cols-1 ${
            analysis.lossChartMode ? 'lg:grid-cols-12' : ''
          } gap-6`}
        >
          {/* Score Breakdown Chart */}
          <div
            className={`${
              analysis.lossChartMode ? 'lg:col-span-6' : ''
            } bg-surface border border-border rounded-[12px] p-5 sm:p-6 space-y-4`}
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-semibold text-ink">
                  Score Breakdown
                </h2>
                <p className="text-xs text-ink-muted">
                  Marks scored vs. marks lost out of maximum marks
                </p>
              </div>
              <span className="text-xs font-semibold text-ink tabular-nums">
                Max: {formatMarkValue(analysis.maxMarks)} marks
              </span>
            </div>

            {/* SVG Horizontal Proportional Bar Chart with Axis */}
            <div className="space-y-2">
              <svg
                viewBox="0 0 400 56"
                className="w-full h-auto overflow-visible"
                role="img"
                aria-label={`Score breakdown: ${analysis.marksScored} scored (${analysis.scoredShare}%), ${analysis.marksLost} lost (${analysis.lostShare}%), out of ${analysis.maxMarks} maximum marks`}
              >
                {/* Track */}
                <rect
                  x="0"
                  y="6"
                  width="400"
                  height="24"
                  rx="6"
                  fill="var(--rt-surface-subtle)"
                />
                {/* Marks Scored */}
                {analysis.scoredShare > 0 && (
                  <rect
                    x="0"
                    y="6"
                    width={Math.max(4, (analysis.scoredShare / 100) * 400)}
                    height="24"
                    rx={analysis.lostShare === 0 ? '6' : '0'}
                    fill="var(--rt-forest)"
                  />
                )}
                {/* Marks Lost */}
                {analysis.lostShare > 0 && (
                  <rect
                    x={(analysis.scoredShare / 100) * 400}
                    y="6"
                    width={Math.max(4, (analysis.lostShare / 100) * 400)}
                    height="24"
                    rx={analysis.scoredShare === 0 ? '6' : '0'}
                    fill="var(--rt-amber)"
                  />
                )}

                {/* Axis Baseline & Ticks */}
                <line
                  x1="0"
                  y1="38"
                  x2="400"
                  y2="38"
                  stroke="var(--rt-border)"
                  strokeWidth="1"
                />
                <text
                  x="0"
                  y="52"
                  fill="var(--rt-ink-subtle)"
                  fontSize="10"
                  textAnchor="start"
                >
                  0
                </text>
                <text
                  x="200"
                  y="52"
                  fill="var(--rt-ink-subtle)"
                  fontSize="10"
                  textAnchor="middle"
                >
                  {formatMarkValue(analysis.maxMarks / 2)} (50%)
                </text>
                <text
                  x="400"
                  y="52"
                  fill="var(--rt-ink-subtle)"
                  fontSize="10"
                  textAnchor="end"
                >
                  {formatMarkValue(analysis.maxMarks)} (100%)
                </text>
              </svg>

              {/* Legend & Numerical Metrics */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-border text-xs">
                <div className="flex items-center justify-between sm:block space-y-0.5">
                  <div className="flex items-center gap-1.5 text-ink-muted">
                    <span
                      className="w-2.5 h-2.5 rounded-xs bg-forest shrink-0"
                      aria-hidden="true"
                    />
                    <span>Marks Scored</span>
                  </div>
                  <p className="font-semibold text-ink tabular-nums">
                    {formatMarkValue(analysis.marksScored)} ({analysis.scoredShare}%)
                  </p>
                </div>

                <div className="flex items-center justify-between sm:block space-y-0.5">
                  <div className="flex items-center gap-1.5 text-ink-muted">
                    <span
                      className="w-2.5 h-2.5 rounded-xs bg-amber shrink-0"
                      aria-hidden="true"
                    />
                    <span>Marks Lost</span>
                  </div>
                  <p className="font-semibold text-amber tabular-nums">
                    {formatMarkValue(analysis.marksLost)} ({analysis.lostShare}%)
                  </p>
                </div>

                <div className="flex items-center justify-between sm:block space-y-0.5">
                  <div className="flex items-center gap-1.5 text-ink-muted">
                    <span
                      className="w-2.5 h-2.5 rounded-xs bg-surface-subtle border border-border shrink-0"
                      aria-hidden="true"
                    />
                    <span>Maximum Marks</span>
                  </div>
                  <p className="font-semibold text-ink tabular-nums">
                    {formatMarkValue(analysis.maxMarks)}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Marks Lost by Chapter or Mistake Category Chart (shown only when >= 2 groups exist) */}
          {analysis.lossChartMode && chartItems.length >= 2 && (
            <div className="lg:col-span-6 bg-surface border border-border rounded-[12px] p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h2 className="font-display text-base font-semibold text-ink">
                    {analysis.lossChartMode === 'chapter'
                      ? 'Marks Lost by Chapter'
                      : 'Marks Lost by Mistake Category'}
                  </h2>
                  <p className="text-xs text-ink-muted">
                    Share of {formatMarkValue(analysis.categorizedMarks)} logged lost{' '}
                    {analysis.categorizedMarks === 1 ? 'mark' : 'marks'}
                  </p>
                </div>
              </div>

              <div
                role="img"
                aria-label={
                  analysis.lossChartMode === 'chapter'
                    ? 'Bar chart showing marks lost per chapter'
                    : 'Bar chart showing marks lost per mistake category'
                }
                className="space-y-3"
              >
                {chartItems.map((item) => {
                  const widthPct =
                    maxChartMarks > 0
                      ? Math.max(6, Math.round((item.marks / maxChartMarks) * 100))
                      : 0;
                  return (
                    <div key={item.key} className="space-y-1">
                      <div className="flex items-baseline justify-between gap-3 text-xs">
                        <span className="font-medium text-ink break-words min-w-0">
                          {item.label}
                        </span>
                        <span className="font-semibold text-ink tabular-nums shrink-0">
                          {formatMarkValue(item.marks)}m ({item.share}%)
                        </span>
                      </div>
                      <div className="h-2.5 w-full rounded-sm bg-surface-subtle overflow-hidden">
                        <div
                          className={`h-full rounded-sm ${item.barStyle}`}
                          style={{ width: `${widthPct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}

                {/* X-axis Scale */}
                <div className="flex items-center justify-between pt-2 border-t border-border text-[11px] text-ink-subtle tabular-nums">
                  <span>0 marks</span>
                  <span>{formatMarkValue(maxChartMarks / 2)} marks</span>
                  <span>{formatMarkValue(maxChartMarks)} marks</span>
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Breakdown & Course Correction */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Question-by-Question Table */}
        <section className="lg:col-span-8 bg-surface border border-border rounded-[12px] overflow-hidden">
          <div className="px-5 py-4 border-b border-border">
            <h2 className="font-display text-base font-semibold text-ink">
              Question-by-Question Mistake Log
            </h2>
          </div>

          {!test.mistakes || test.mistakes.length === 0 ? (
            <div className="px-6 py-10 text-center space-y-1">
              <p className="text-sm text-ink-muted">
                No individual mistakes were logged for this test.
              </p>
              {analysis.marksLost > 0 && (
                <p className="text-xs text-ink-subtle tabular-nums">
                  {analysis.marksLost} lost {analysis.marksLost === 1 ? 'mark remains' : 'marks remain'} uncategorized.
                </p>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-border bg-surface-subtle/60 text-xs font-medium text-ink-muted">
                    <th className="py-3 px-4 sm:px-5">Q#</th>
                    <th className="py-3 px-4">Chapter & Notes</th>
                    <th className="py-3 px-4">Mistake Type</th>
                    <th className="py-3 px-4 sm:px-5 text-right">Lost</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {test.mistakes.map((mistake) => {
                    const noteText =
                      mistake.note &&
                      mistake.note.trim() &&
                      mistake.note !== 'Logged for review.'
                        ? mistake.note.trim()
                        : '';

                    return (
                      <tr key={mistake.id} className="align-top">
                        <td className="py-4 px-4 sm:px-5 text-sm font-semibold text-ink tabular-nums whitespace-nowrap">
                          {mistake.questionNo}
                        </td>
                        <td className="py-4 px-4 space-y-1 min-w-[180px]">
                          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                            <p className="text-sm font-semibold text-ink break-words">
                              {mistake.chapter}
                            </p>
                            {mistake.questionFormat && (
                              <span className="text-xs text-ink-muted">
                                · {mistake.questionFormat}
                              </span>
                            )}
                          </div>
                          {noteText && (
                            <p className="text-xs text-ink-muted leading-relaxed break-words">
                              {noteText}
                            </p>
                          )}
                        </td>
                        <td className="py-4 px-4 whitespace-nowrap">
                          <MistakeCategoryLabel category={mistake.category} />
                        </td>
                        <td className="py-4 px-4 sm:px-5 text-right text-sm font-semibold text-amber tabular-nums whitespace-nowrap">
                          −{mistake.marksLost}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Right Breakdown & Takeaway */}
        <aside className="lg:col-span-4 space-y-6">
          {analysis.breakdown.length > 0 && (
            <section className="bg-surface border border-border rounded-[12px] p-5 space-y-4">
              <h2 className="font-display text-base font-semibold text-ink">
                Error Distribution
              </h2>

              <div className="space-y-3.5">
                {analysis.breakdown.map((item) => {
                  const meta = getCategoryMeta(item.category);
                  return (
                    <div key={item.category} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <MistakeCategoryLabel category={item.category} />
                        <span className="text-ink-muted tabular-nums shrink-0">
                          {item.marks}m ({item.share}%)
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-surface-subtle overflow-hidden">
                        <div
                          className={`h-full rounded-full ${meta.barClass}`}
                          style={{ width: `${item.share}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
                {analysis.uncategorizedMarks > 0 && (
                  <p className="pt-2 border-t border-border text-xs text-ink-muted tabular-nums">
                    +{analysis.uncategorizedMarks} lost{' '}
                    {analysis.uncategorizedMarks === 1 ? 'mark' : 'marks'} uncategorized.
                  </p>
                )}
              </div>
            </section>
          )}

          {test.takeaway?.trim() && (
            <section className="bg-sage border border-border-sage rounded-[12px] p-5 space-y-2.5">
              <div className="flex items-center gap-2">
                <Compass className="w-4 h-4 text-forest-ink shrink-0" aria-hidden="true" />
                <h2 className="font-display text-base font-semibold text-ink">
                  Course Correction
                </h2>
              </div>
              <p className="text-sm text-ink-muted leading-relaxed break-words">
                {test.takeaway.trim()}
              </p>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
