import { ArrowUpRight, Plus } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import MistakeCategoryLabel, { getCategoryMeta } from '../components/MistakeCategoryIndicator';
import { useAuth } from '../context/AuthContext';
import { useProfile } from '../context/ProfileContext';
import { useTests } from '../context/TestsContext';
import {
  computeDashboardSummary,
  formatTestDate,
  getAccuracy,
  getDominantMistakeCategory,
  getProfileScopedTests,
} from '../data/sampleTests';

export default function DashboardPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { activeProfile } = useProfile();
  const { tests, loadingTests, firestoreError } = useTests();
  const [subjectFilter, setSubjectFilter] = useState('All');

  const profileTests = useMemo(
    () => getProfileScopedTests(tests, activeProfile),
    [tests, activeProfile]
  );

  const summary = useMemo(
    () => computeDashboardSummary(profileTests),
    [profileTests]
  );

  const availableSubjects = useMemo(() => {
    const profileSubjects = activeProfile?.subjects || [];
    return ['All', ...profileSubjects];
  }, [activeProfile?.subjects]);

  useEffect(() => {
    if (!availableSubjects.includes(subjectFilter)) {
      setSubjectFilter('All');
    }
  }, [availableSubjects, subjectFilter]);

  const filteredTests = useMemo(() => {
    if (subjectFilter === 'All') return profileTests;
    return profileTests.filter((t) => t.subject === subjectFilter);
  }, [profileTests, subjectFilter]);

  const streamLabel = activeProfile?.stream ? ` · ${activeProfile.stream}` : '';
  const studentHeading = `${activeProfile?.displayName || 'Student'} · Class ${
    activeProfile?.classLevel || 12
  } · ${activeProfile?.board || 'CBSE'}${streamLabel} · ${
    activeProfile?.academicSession || ''
  }${user ? '' : ' (Demo)'}`;

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border pb-6">
        <div className="space-y-1">
          <p className="text-xs font-medium text-ink-muted">{studentHeading}</p>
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

      {firestoreError && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-coral-soft border border-coral/30 text-sm text-coral font-medium"
        >
          {firestoreError}
        </div>
      )}

      {/* 4-Column Summary Strip */}
      <section aria-label="Key academic metrics" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-surface border border-border rounded-[12px] p-5 space-y-1.5">
          <p className="text-xs font-medium text-ink-muted">Average Accuracy</p>
          <p className="font-display text-2xl font-bold text-ink tabular-nums">
            {summary.averageAccuracy}%
          </p>
          <p className="text-xs text-forest-ink">
            Across {summary.testsCount} logged {summary.testsCount === 1 ? 'test' : 'tests'}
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
          <p className="text-xs font-medium text-ink-muted">Active Subjects</p>
          <p className="font-display text-2xl font-bold text-ink tabular-nums">
            {activeProfile?.subjects?.length || 0}
          </p>
          <p className="text-xs text-ink-muted truncate">
            {activeProfile?.subjects?.join(', ') || 'None selected'}
          </p>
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
                Filtered to your Class {activeProfile?.classLevel} subject combination.
              </p>
            </div>

            {availableSubjects.length > 1 && (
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
            )}
          </div>

          {loadingTests ? (
            <div className="divide-y divide-border">
              {[0, 1, 2].map((row) => (
                <div key={row} className="px-5 py-4 flex items-center justify-between gap-4">
                  <div className="space-y-2 flex-1">
                    <div className="h-4 w-56 bg-surface-subtle rounded animate-pulse" />
                    <div className="h-3 w-36 bg-surface-subtle rounded animate-pulse" />
                  </div>
                  <div className="h-4 w-16 bg-surface-subtle rounded animate-pulse" />
                </div>
              ))}
            </div>
          ) : filteredTests.length === 0 ? (
            <div className="px-6 py-12 text-center space-y-3">
              <p className="text-sm font-medium text-ink">
                {profileTests.length === 0
                  ? 'No tests logged for your selected subjects yet.'
                  : 'No tests match this subject filter yet.'}
              </p>
              <Link
                to="/app/tests/new"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-forest-ink hover:underline"
              >
                <span>Log your first test</span>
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
                Share of lost marks across your active subjects
              </p>
            </div>

            {summary.categoryBreakdown.length === 0 ? (
              <p className="text-xs text-ink-muted">
                Log a test with missed questions to see your pattern breakdown.
              </p>
            ) : (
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
            )}
          </section>

          {/* Priority Focus Chapters */}
          <section className="bg-surface border border-border rounded-[12px] p-5 space-y-4">
            <div className="space-y-0.5">
              <h2 className="font-display text-base font-semibold text-ink">
                Weak Areas to Revisit
              </h2>
              <p className="text-xs text-ink-muted">
                Chapters ranked by marks lost in your active subjects
              </p>
            </div>

            {summary.priorityChapters.length === 0 ? (
              <p className="text-xs text-ink-muted">
                Chapters needing review will appear here after your first logged test.
              </p>
            ) : (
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
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
