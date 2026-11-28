import { ArrowUpRight, Plus, Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import MistakeCategoryLabel from '../components/MistakeCategoryIndicator';
import { useProfile } from '../context/ProfileContext';
import { useTests } from '../context/TestsContext';
import {
  formatTestDate,
  getAccuracy,
  getDominantMistakeCategory,
  getProfileScopedTests,
  getRecoverableMarks,
} from '../data/sampleTests';
import { deduplicateSubjectsList } from '../data/subjectCatalogue';

export default function TestsListPage() {
  const navigate = useNavigate();
  const { activeProfile } = useProfile();
  const { tests, loadingTests } = useTests();
  const [query, setQuery] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('All');

  const profileTests = useMemo(
    () => getProfileScopedTests(tests, activeProfile),
    [tests, activeProfile]
  );

  const subjects = useMemo(() => {
    const merged = deduplicateSubjectsList([
      ...(activeProfile?.subjects || []),
      ...profileTests.map((t) => t.subject),
    ]);
    return ['All', ...merged];
  }, [activeProfile?.subjects, profileTests]);

  useEffect(() => {
    if (!subjects.includes(subjectFilter)) {
      setSubjectFilter('All');
    }
  }, [subjects, subjectFilter]);

  const filteredTests = useMemo(() => {
    const q = query.trim().toLowerCase();
    return profileTests.filter((test) => {
      const matchesSubject =
        subjectFilter === 'All' || test.subject === subjectFilter;
      const matchesQuery =
        !q ||
        test.title.toLowerCase().includes(q) ||
        test.subject.toLowerCase().includes(q) ||
        test.type.toLowerCase().includes(q);
      return matchesSubject && matchesQuery;
    });
  }, [profileTests, query, subjectFilter]);

  return (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border pb-6">
        <div className="space-y-1">
          <p className="text-xs font-medium text-ink-muted">
            Test Archive · Class {activeProfile?.classLevel} {activeProfile?.board || 'CBSE'}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink">
            Logged Assessments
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

      {/* Search & Subject Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative w-full md:max-w-sm">
          <Search
            className="w-4 h-4 text-ink-subtle absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by test title or subject"
            aria-label="Search tests"
            className="w-full min-h-[40px] pl-10 pr-3.5 py-2 rounded-lg border border-border bg-surface text-sm text-ink placeholder:text-ink-subtle focus:border-forest focus:outline-none"
          />
        </div>

        <div
          role="group"
          aria-label="Filter tests by subject"
          className="flex items-center gap-1 p-1 rounded-lg bg-surface-subtle overflow-x-auto"
        >
          {subjects.map((subject) => {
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

      {/* Tests Table */}
      <section className="bg-surface border border-border rounded-[12px] overflow-hidden">
        {loadingTests ? (
          <div className="divide-y divide-border">
            {[0, 1, 2].map((row) => (
              <div key={row} className="px-5 py-4 flex items-center justify-between gap-4">
                <div className="space-y-2 flex-1">
                  <div className="h-4 w-56 bg-surface-subtle rounded animate-pulse" />
                  <div className="h-3 w-40 bg-surface-subtle rounded animate-pulse" />
                </div>
                <div className="h-4 w-20 bg-surface-subtle rounded animate-pulse" />
              </div>
            ))}
          </div>
        ) : filteredTests.length === 0 ? (
          <div className="px-6 py-14 text-center space-y-3">
            <p className="text-sm font-medium text-ink">
              {profileTests.length === 0
                ? 'No tests logged for your active subjects yet.'
                : 'No tests match your current search or filter.'}
            </p>
            {profileTests.length === 0 ? (
              <Link
                to="/app/tests/new"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-forest-ink hover:underline"
              >
                <span>Add your first test</span>
                <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setSubjectFilter('All');
                }}
                className="text-sm font-semibold text-forest-ink hover:underline cursor-pointer"
              >
                Reset filters
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border bg-surface-subtle/60 text-xs font-medium text-ink-muted">
                  <th className="py-3 px-5">Assessment</th>
                  <th className="py-3 px-4 hidden md:table-cell">Primary Pattern</th>
                  <th className="py-3 px-4 text-right">Score</th>
                  <th className="py-3 px-4 text-right hidden sm:table-cell">Accuracy</th>
                  <th className="py-3 px-4 text-right hidden lg:table-cell">Recoverable</th>
                  <th className="py-3 px-5 text-right">Analysis</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredTests.map((test) => {
                  const accuracy = getAccuracy(test);
                  const dominant = getDominantMistakeCategory(test);
                  const recoverable = getRecoverableMarks(test);

                  return (
                    <tr
                      key={test.id}
                      onClick={() => navigate(`/app/tests/${test.id}`)}
                      className="hover:bg-surface-subtle/60 transition-colors cursor-pointer group"
                    >
                      <td className="py-4 px-5">
                        <p className="text-sm font-semibold text-ink group-hover:text-forest-ink">
                          {test.title}
                        </p>
                        <p className="text-xs text-ink-muted mt-0.5">
                          {test.subject} · {test.type} · {formatTestDate(test.date)}
                        </p>
                      </td>
                      <td className="py-4 px-4 hidden md:table-cell">
                        <MistakeCategoryLabel category={dominant} />
                      </td>
                      <td className="py-4 px-4 text-right text-sm font-semibold text-ink tabular-nums whitespace-nowrap">
                        {test.marksScored} / {test.maxMarks}
                      </td>
                      <td className="py-4 px-4 text-right text-sm text-ink-muted tabular-nums hidden sm:table-cell whitespace-nowrap">
                        {accuracy}%
                      </td>
                      <td className="py-4 px-4 text-right text-sm font-medium text-amber tabular-nums hidden lg:table-cell whitespace-nowrap">
                        +{recoverable} marks
                      </td>
                      <td className="py-4 px-5 text-right">
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-forest-ink">
                          <span>Open</span>
                          <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
