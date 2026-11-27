import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export default function ThemeToggle({ compact = false, className = '' }) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      className={`inline-flex items-center justify-center gap-2 min-h-[40px] px-3 py-2 rounded-lg border border-border bg-surface text-ink-muted hover:text-ink hover:bg-surface-subtle transition-colors cursor-pointer whitespace-nowrap shrink-0 text-sm font-medium ${className}`}
    >
      {isDark ? (
        <Sun className="w-4 h-4 text-amber shrink-0" aria-hidden="true" />
      ) : (
        <Moon className="w-4 h-4 text-forest-ink shrink-0" aria-hidden="true" />
      )}
      {!compact && (
        <span>{isDark ? 'Light mode' : 'Dark mode'}</span>
      )}
    </button>
  );
}
