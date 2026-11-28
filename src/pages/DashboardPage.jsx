import { ArrowUpRight, Play, Plus, Target } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import MistakeCategoryLabel, { getCategoryMeta } from '../components/MistakeCategoryIndicator';
import { useAuth } from '../context/AuthContext';
import { usePractice } from '../context/PracticeContext';
import { useProfile } from '../context/ProfileContext';
import { useTests } from '../context/TestsContext';
import {
  computeDashboardSummary,
  formatTestDate,
  getAccuracy,
  getDominantMistakeCategory,
  getProfileScopedTests,
} from '../data/sampleTests';
import { deduplicateSubjectsList } from '../data/subjectCatalogue';

export default function DashboardPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { activeProfile } = useProfile();
  const { tests, loadingTests, firestoreError } = useTests();
  const { sessions } = usePractice();
  const [subjectFilter, setSubjectFilter] = useState('All');

  const latestInProgressSession = useMemo(
    () => (sessions || []).find((s) => s.status !== 'completed') || null,
    [sessions]
  );

  const profileTests = useMemo(
    () => getProfileScopedTests(tests, activeProfile),
    [tests, activeProfile]
  );

  const summary = useMemo(
    () => computeDashboardSummary(profileTests),
    [profileTests]
  );

  const availableSubjects = useMemo(() => {
    const merged = deduplicateSubjectsList([
      ...(activeProfile?.subjects || []),
      ...profileTests.map((t) => t.subject),
    ]);
    return ['All', ...merged];
  }, [activeProfile?.subjects, profileTests]);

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
  } · ${activeProfile?.board || 'CBSE'}${streamLabel}${
    activeProfile?.academicSession ? ` · ${activeProfile.academicSession}` : ''
  }${user ? '' : ' (Demo)'}`;

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border pb-5">
        <div className="space-y-1 min-w-0">
          <p className="text-xs font-medium text-ink-muted truncate">{studentHeading}</p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink">
            Performance Overview
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Link
            to="/app/practice"
            className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 rounded-lg bg-sage hover:bg-sage-strong border border-border-sage text-forest-ink text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <Target className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Smart Practice</span>
          </Link>

          <Link
            to="/app/tests/new"
            className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 rounded-lg bg-forest hover:bg-forest-hover text-on-forest text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Add a Test</span>
          </Link>
        </div>
      </header>

      {latestInProgressSession && (
        <div className="p-4 rounded-xl bg-sage border border-border-sage flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0 space-y-0.5">
            <p className="text-sm font-semibold text-ink truncate">
              Resume Smart Practice · {latestInProgressSession.subject}
            </p>
            <p className="text-xs text-ink-muted tabular-nums truncate">
              {(latestInProgressSession.chapters || []).join(', ')} ·{' '}
              {latestInProgressSession.answeredCount || 0} /{' '}
              {latestInProgressSession.questionCount || 0} answered
            </p>
          </div>
          <Link
            to={`/app/practice/session/${latestInProgressSession.id}`}
            className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-4 py-1.5 rounded-lg bg-forest hover:bg-forest-hover text-on-forest text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <Play className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Resume Session</span>
          </Link>
        </div>
      )}

      {firestoreError && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-coral-soft border border-coral/30 text-sm text-coral font-medium"
        >
          {firestoreError}
        </div>
      )}

      {/* 1. Main Summary Area */}
      <section aria-label="Key academic metrics" className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-surface border border-border rounded-[12px] p-4 sm:p-5 space-y-1">
          <p className="text-xs font-medium text-ink-muted">Average Accuracy</p>
          <p className="font-display text-xl sm:text-2xl font-bold text-ink tabular-nums">
            {summary.averageAccuracy}%
          </p>
          <p className="text-xs text-forest-ink tabular-nums">
            {summary.testsCount} {summary.testsCount === 1 ? 'test' : 'tests'}
          </p>
        </div>

        <div className="bg-surface border border-border rounded-[12px] p-4 sm:p-5 space-y-1">
          <p className="text-xs font-medium text-ink-muted">Top Mistake Pattern</p>
          <p className="font-display text-lg sm:text-xl font-bold text-ink truncate">
            {summary.topCategory}
          </p>
          <p className="text-xs text-amber tabular-nums">
            {summary.topCategoryShare}% of lost marks
          </p>
        </div>

        <div className="bg-surface border border-border rounded-[12px] p-4 sm:p-5 space-y-1">
          <p className="text-xs font-medium text-ink-muted">Recoverable Marks</p>
          <p className="font-display text-xl sm:text-2xl font-bold text-ink tabular-nums">
            +{summary.avgRecoverableMarks}
          </p>
          <p className="text-xs text-ink-muted">Avg per test</p>
        </div>

        <div className="bg-sage border border-border-sage rounded-[12px] p-4 sm:p-5 space-y-1">
          <p className="text-xs font-medium text-ink-muted">Active Subjects</p>
          <p className="font-display text-xl sm:text-2xl font-bold text-ink tabular-nums">
            {activeProfile?.subjects?.length || 0}
          </p>
          <p className="text-xs text-ink-muted truncate">
            {activeProfile?.subjects?.join(', ') || 'None selected'}
          </p>
        </div>
      </section>

      {/* 2. Primary Zone: Recent Tests + Mistake Patterns directly after summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Recent Tests */}
        <section className="lg:col-span-8 bg-surface border border-border rounded-[12px] overflow-hidden">
          <div className="px-5 py-4 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="font-display text-base font-semibold text-ink">
              Recent Tests
            </h2>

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
            <div className="px-6 py-10 text-center space-y-3">
              <p className="text-sm font-medium text-ink">
                {profileTests.length === 0
                  ? 'No tests logged yet.'
                  : 'No tests match this subject filter.'}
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
                    className="w-full text-left px-5 py-4 hover:bg-surface-subtle/70 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 cursor-pointer group"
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

        {/* Mistake Patterns */}
        <section className="lg:col-span-4 bg-sage/70 border border-border-sage rounded-[12px] p-5 space-y-4">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-display text-base font-semibold text-ink">
              Mistake Patterns
            </h2>
            <span className="text-xs text-ink-muted">Share of lost marks</span>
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

          <div className="pt-2 border-t border-border-sage">
            <Link
              to="/app/practice"
              className="w-full inline-flex items-center justify-center gap-2 min-h-[40px] px-4 py-2 rounded-lg bg-forest hover:bg-forest-hover text-on-forest text-xs font-semibold transition-colors"
            >
              <Target className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>
                {summary.priorityChapters.length > 0
                  ? 'Practise Weak Areas'
                  : 'Open Smart Practice'}
              </span>
            </Link>
          </div>
        </section>
      </div>

      {/* 3. Lower-Priority Information: Weak Areas to Revisit + Subject Accuracy */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Weak Areas to Revisit */}
        <section className="lg:col-span-6 bg-surface border border-border rounded-[12px] p-5 space-y-4">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-display text-base font-semibold text-ink">
              Weak Areas to Revisit
            </h2>
            <span className="text-xs text-ink-muted">By recurrence</span>
          </div>

          {summary.priorityChapters.length === 0 ? (
            <p className="text-xs text-ink-muted leading-relaxed">
              {summary.testsCount === 0
                ? 'Chapters needing review will appear here after your first logged test.'
                : 'No chapter-level mistakes logged across your recorded tests yet.'}
            </p>
          ) : (
            <div className="divide-y divide-border">
              {summary.priorityChapters.map((chapter) => (
                <div
                  key={`${chapter.subject}-${chapter.chapter}`}
                  className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3"
                >
                  <Link
                    to={`/app/tests/${chapter.testId}`}
                    className="min-w-0 space-y-0.5 group flex-1"
                  >
                    <div className="flex items-baseline gap-2">
                      <p className="text-sm font-medium text-ink group-hover:text-forest-ink truncate">
                        {chapter.chapter}
                      </p>
                      {chapter.isRecurring && (
                        <span className="text-[11px] font-semibold text-coral shrink-0">
                          Recurring
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-ink-muted tabular-nums">
                      {chapter.subject} · {chapter.distinctTestsWithMistakes}{' '}
                      {chapter.distinctTestsWithMistakes === 1 ? 'test' : 'tests'} ·{' '}
                      {chapter.mistakeCount}{' '}
                      {chapter.mistakeCount === 1 ? 'mistake' : 'mistakes'}
                      {chapter.dominantCategory ? ` · ${chapter.dominantCategory}` : ''}
                    </p>
                  </Link>

                  <div className="text-right space-y-1 shrink-0 pt-0.5">
                    <p className="text-xs font-semibold text-amber tabular-nums whitespace-nowrap">
                      −{chapter.marksLost}m
                    </p>
                    <Link
                      to={`/app/practice?subject=${encodeURIComponent(
                        chapter.subject
                      )}&chapter=${encodeURIComponent(chapter.chapter)}`}
                      className="inline-block text-[11px] font-semibold text-forest-ink hover:underline whitespace-nowrap"
                    >
                      Practise →
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}

          {summary.uncategorizedLostMarks > 0 && (
            <p className="pt-3 border-t border-border text-xs text-ink-subtle tabular-nums">
              {summary.uncategorizedLostMarks} lost{' '}
              {summary.uncategorizedLostMarks === 1 ? 'mark has' : 'marks have'} no question breakdown yet.
            </p>
          )}
        </section>

        {/* Subject Accuracy & Coverage */}
        {!loadingTests && summary.subjectPerformance.length > 0 && (
          <section className="lg:col-span-6 bg-surface border border-border rounded-[12px] overflow-hidden">
            <div className="px-5 py-4 border-b border-border flex items-baseline justify-between gap-2">
              <h2 className="font-display text-base font-semibold text-ink">
                Subject Accuracy & Coverage
              </h2>
              <span className="text-xs text-ink-muted">Cumulative</span>
            </div>
            <div className="divide-y divide-border">
              {summary.subjectPerformance.map((subj) => (
                <div
                  key={subj.subject}
                  className="px-5 py-3.5 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-sm font-semibold text-ink truncate">
                      {subj.subject}
                    </p>
                    <p className="text-xs text-ink-muted tabular-nums">
                      {subj.testsCount} {subj.testsCount === 1 ? 'test' : 'tests'} ·{' '}
                      {subj.chaptersCovered.length}{' '}
                      {subj.chaptersCovered.length === 1 ? 'chapter' : 'chapters'} covered
                    </p>
                  </div>
                  <div className="text-right tabular-nums shrink-0">
                    <p className="text-sm font-semibold text-forest-ink">
                      {subj.overallAccuracy}%
                    </p>
                    <p className="text-xs text-ink-muted">
                      {subj.totalMarksScored} / {subj.totalMaxMarks}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
