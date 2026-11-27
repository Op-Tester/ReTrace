import { LogOut, Moon, Sun } from 'lucide-react';
import { Link } from 'react-router-dom';
import MistakeCategoryLabel from '../components/MistakeCategoryIndicator';
import { useTheme } from '../context/ThemeContext';
import { DEMO_STUDENT, MISTAKE_CATEGORIES } from '../data/sampleTests';

const CATEGORY_DESCRIPTIONS = {
  'Formula / Sign Slip':
    'Known concept, but a sign convention, unit conversion, or formula constant slipped during substitution.',
  'Conceptual Gap':
    'Underlying rule, derivation, or condition was misunderstood and needs targeted revision.',
  'Calculation Error':
    'Arithmetic, algebraic expansion, or logarithm slip during multi-step solving.',
  'Misread Question':
    'Missed a constraint, asked quantity, or negative phrasing in the prompt.',
  'Time Pressure':
    'Ran short on time near the end of the paper, leaving steps incomplete or rushed.',
};

export default function ProfilePage() {
  const { theme, setTheme } = useTheme();

  return (
    <div className="space-y-8 max-w-4xl">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border pb-6">
        <div className="space-y-1">
          <p className="text-xs font-medium text-ink-muted">Student Profile</p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink">
            {DEMO_STUDENT.name}
          </h1>
          <p className="text-sm text-ink-muted">
            {DEMO_STUDENT.grade} · {DEMO_STUDENT.board} · {DEMO_STUDENT.stream}
          </p>
        </div>

        <Link
          to="/"
          className="inline-flex items-center justify-center gap-2 min-h-[40px] px-4 py-2 rounded-lg border border-border bg-surface hover:bg-surface-subtle text-sm font-semibold text-ink transition-colors whitespace-nowrap shrink-0"
        >
          <LogOut className="w-4 h-4 text-ink-muted" aria-hidden="true" />
          <span>Exit Demo View</span>
        </Link>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Academic Context */}
        <section className="bg-surface border border-border rounded-[12px] p-6 space-y-4">
          <h2 className="font-display text-base font-semibold text-ink">
            Academic Context
          </h2>
          <dl className="space-y-3 text-sm">
            <div className="flex items-center justify-between gap-4 py-1 border-b border-border">
              <dt className="text-ink-muted">Student</dt>
              <dd className="font-medium text-ink">{DEMO_STUDENT.name}</dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-1 border-b border-border">
              <dt className="text-ink-muted">Class</dt>
              <dd className="font-medium text-ink">{DEMO_STUDENT.grade}</dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-1 border-b border-border">
              <dt className="text-ink-muted">Stream</dt>
              <dd className="font-medium text-ink">{DEMO_STUDENT.stream}</dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-1">
              <dt className="text-ink-muted">Focus</dt>
              <dd className="font-medium text-ink">{DEMO_STUDENT.target}</dd>
            </div>
          </dl>
        </section>

        {/* Theme Preference */}
        <section className="bg-sage border border-border-sage rounded-[12px] p-6 space-y-4">
          <div className="space-y-1">
            <h2 className="font-display text-base font-semibold text-ink">
              Appearance
            </h2>
            <p className="text-xs text-ink-muted">
              Choose how ReTrace looks on this device. Your preference is saved locally.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <button
              type="button"
              onClick={() => setTheme('light')}
              className={`flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-lg border text-sm font-semibold transition-colors cursor-pointer ${
                theme === 'light'
                  ? 'bg-forest text-on-forest border-forest'
                  : 'bg-surface text-ink border-border hover:bg-surface-subtle'
              }`}
            >
              <Sun className="w-4 h-4" aria-hidden="true" />
              <span>Light</span>
            </button>

            <button
              type="button"
              onClick={() => setTheme('dark')}
              className={`flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-lg border text-sm font-semibold transition-colors cursor-pointer ${
                theme === 'dark'
                  ? 'bg-forest text-on-forest border-forest'
                  : 'bg-surface text-ink border-border hover:bg-surface-subtle'
              }`}
            >
              <Moon className="w-4 h-4" aria-hidden="true" />
              <span>Dark</span>
            </button>
          </div>
        </section>
      </div>

      {/* Mistake Taxonomy Reference */}
      <section className="bg-surface border border-border rounded-[12px] p-6 space-y-4">
        <div className="space-y-1">
          <h2 className="font-display text-base font-semibold text-ink">
            Mistake Taxonomy
          </h2>
          <p className="text-xs text-ink-muted">
            ReTrace classifies missed questions into five practical categories to separate knowledge gaps from execution slips.
          </p>
        </div>

        <div className="divide-y divide-border">
          {MISTAKE_CATEGORIES.map((category) => (
            <div
              key={category}
              className="py-3.5 first:pt-1 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
            >
              <div className="sm:w-52 shrink-0">
                <MistakeCategoryLabel category={category} />
              </div>
              <p className="text-xs sm:text-sm text-ink-muted flex-1">
                {CATEGORY_DESCRIPTIONS[category]}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
