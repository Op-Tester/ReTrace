import { ArrowUpRight, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import MistakeCategoryLabel, { getCategoryMeta } from '../components/MistakeCategoryIndicator';
import { useTests } from '../context/TestsContext';
import {
  computeDashboardSummary,
  DEMO_STUDENT,
  formatTestDate,
  getAccuracy,
  getDominantMistakeCategory,
} from '../data/sampleTests';

export default function DashboardPage() {
  const navigate = useNavigate();
  const { tests } = useTests();
  const [subjectFilter, setSubjectFilter] = useState('All');

  const summary = useMemo(() => computeDashboardSummary(tests), [tests]);

  const availableSubjects = useMemo(() => {
    const unique = Array.from(new Set(tests.map((t) => t.subject)));
    return ['All', ...unique];
  }, [tests]);

  const filteredTests = useMemo(() => {
    if (subjectFilter === 'All') return tests;
    return tests.filter((t) => t.subject === subjectFilter);
  }, [tests, subjectFilter]);

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border pb-6">
        <div className="space-y-1">
          <p className="text-xs font-medium text-ink-muted">
            {DEMO_STUDENT.name} · {DEMO_STUDENT.grade} · {DEMO_STUDENT.stream}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink">
            Performance Overview
          </h1>
        </div>

        <Link
          to="/app/tests/new"
          className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 rounded-lg bg-forest hover:bg-forest-hover text-on-forest text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Add a Test</span>
        </Link>
      </header>

      {/* 4-Column Summary Strip */}
      <section aria-label="Key academic metrics" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-surface border border-border rounded-[12px] p-5 space-y-1.5">
          <p className="text-xs font-medium text-ink-muted">Average Accuracy</p>
          <p className="font-display text-2xl font-bold text-ink tabular-nums">
            {summary.averageAccuracy}%
          </p>
          <p className="text-xs text-forest-ink">
            Across {summary.testsCount} logged tests
          </p>
        </div>

        <div className="bg-surface border border-border rounded-[12px] p-5 space-y-1.5">
          <p className="text-xs font-medium text-ink-muted">Top Mistake Pattern</p>
          <p className="font-display text-xl font-bold text-ink truncate">
            {summary.topCategory}
          </p>
          <p className="text-xs text-amber tabular-nums">
            {summary.topCategoryShare}% of lost marks
          </p>
        </div>

        <div className="bg-surface border border-border rounded-[12px] p-5 space-y-1.5">
          <p className="text-xs font-medium text-ink-muted">Recoverable Marks</p>
          <p className="font-display text-2xl font-bold text-ink tabular-nums">
            +{summary.avgRecoverableMarks}
          </p>
          <p className="text-xs text-ink-muted">
            Average per test from non-concept slips
          </p>
        </div>

        <div className="bg-sage border border-border-sage rounded-[12px] p-5 space-y-1.5">
          <p className="text-xs font-medium text-ink-muted">Subjects Tracked</p>
          <p className="font-display text-2xl font-bold text-ink tabular-nums">
            {summary.testsCount}
          </p>
          <p className="text-xs text-ink-muted truncate">{summary.subjectsLabel}</p>
        </div>
      </section>

      {/* Main Two-Zone Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Recent Tests Table */}
        <section className="lg:col-span-8 bg-surface border border-border rounded-[12px] overflow-hidden">
          <div className="px-5 py-4 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold text-ink">
                Recent Tests
              </h2>
              <p className="text-xs text-ink-muted">
                Select any test to review chapter errors and reflection notes.
              </p>
            </div>

            {/* Interactive Subject Filter */}
            <div
              role="group"
              aria-label="Filter tests by subject"
              className="flex items-center gap-1 p-1 rounded-lg bg-surface-subtle overflow-x-auto"
            >
              {availableSubjects.map((subject) => {
                const active = subjectFilter === subject;
                return (
                  <button
                    key={subject}
                    type="button"
                    onClick={() => setSubjectFilter(subject)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-surface text-ink shadow-xs'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    {subject}
                  </button>
                );
              })}
            </div>
          </div>

          {filteredTests.length === 0 ? (
            <div className="px-6 py-12 text-center space-y-3">
              <p className="text-sm font-medium text-ink">
                No tests match this subject filter yet.
              </p>
              <Link
                to="/app/tests/new"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-forest-ink hover:underline"
              >
                <span>Log a new test</span>
                <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {filteredTests.map((test) => {
                const accuracy = getAccuracy(test);
                const dominant = getDominantMistakeCategory(test);

                return (
                  <button
                    key={test.id}
                    type="button"
                    onClick={() => navigate(`/app/tests/${test.id}`)}
                    className="w-full text-left px-5 py-4 hover:bg-surface-subtle/70 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer group"
                  >
                    <div className="min-w-0 space-y-1">
                      <p className="text-sm font-semibold text-ink group-hover:text-forest-ink transition-colors truncate">
                        {test.title}
                      </p>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-muted">
                        <span>{test.subject}</span>
                        <span aria-hidden="true">·</span>
                        <span>{test.type}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatTestDate(test.date)}</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-5 shrink-0">
                      <div className="hidden md:block text-right">
                        <MistakeCategoryLabel category={dominant} />
                      </div>

                      <div className="text-right tabular-nums">
                        <p className="text-sm font-semibold text-ink">
                          {test.marksScored} / {test.maxMarks}
                        </p>
                        <p className="text-xs text-ink-muted">{accuracy}%</p>
                      </div>

                      <ArrowUpRight
                        className="w-4 h-4 text-ink-subtle group-hover:text-forest-ink shrink-0"
                        aria-hidden="true"
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Right Insights Column */}
        <aside className="lg:col-span-4 space-y-6">
          {/* Mistake Pattern Breakdown */}
          <section className="bg-sage/70 border border-border-sage rounded-[12px] p-5 space-y-4">
            <div className="space-y-0.5">
              <h2 className="font-display text-base font-semibold text-ink">
                Mistake Patterns
              </h2>
              <p className="text-xs text-ink-muted">
                Share of lost marks across all logged tests
              </p>
            </div>

            <div className="space-y-3.5">
              {summary.categoryBreakdown.map((item) => {
                const meta = getCategoryMeta(item.category);
                return (
                  <div key={item.category} className="space-y-1.5">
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
          </section>

          {/* Priority Focus Chapters */}
          <section className="bg-surface border border-border rounded-[12px] p-5 space-y-4">
            <div className="space-y-0.5">
              <h2 className="font-display text-base font-semibold text-ink">
                Chapters to Revisit
              </h2>
              <p className="text-xs text-ink-muted">
                Ranked by marks lost in recent assessments
              </p>
            </div>

            <div className="divide-y divide-border">
              {summary.priorityChapters.map((chapter) => (
                <Link
                  key={`${chapter.subject}-${chapter.chapter}`}
                  to={`/app/tests/${chapter.testId}`}
                  className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3 group"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-ink group-hover:text-forest-ink truncate">
                      {chapter.chapter}
                    </p>
                    <p className="text-xs text-ink-muted">
                      {chapter.subject} · {chapter.occurrences}{' '}
                      {chapter.occurrences === 1 ? 'mistake' : 'mistakes'}
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-amber tabular-nums whitespace-nowrap shrink-0">
                    −{chapter.marksLost} marks
                  </span>
                </Link>
              ))}
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
