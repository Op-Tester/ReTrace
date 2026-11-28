import { FileText, Home, PlusCircle, Target, User } from 'lucide-react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useProfile } from '../context/ProfileContext';
import BrandLogo from './BrandLogo';
import ThemeToggle from './ThemeToggle';

export default function AppShell({ children }) {
  const location = useLocation();
  const { user } = useAuth();
  const { activeProfile } = useProfile();

  const isHomeActive = location.pathname === '/app';
  const isPracticeActive = location.pathname.startsWith('/app/practice');
  const isAddTestActive = location.pathname === '/app/tests/new';
  const isTestsActive =
    location.pathname === '/app/tests' ||
    (location.pathname.startsWith('/app/tests/') && !isAddTestActive);
  const isProfileActive =
    location.pathname === '/app/profile' ||
    location.pathname.startsWith('/app/account/');

  const navItemClass = (active) =>
    `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
      active
        ? 'bg-sage text-forest-ink font-semibold border border-border-sage'
        : 'text-ink-muted hover:text-ink hover:bg-surface-subtle border border-transparent'
    }`;

  const profileTitle = activeProfile?.displayName || user?.displayName || user?.email || 'Student';
  const profileSubtitle = user
    ? `Class ${activeProfile?.classLevel || ''} · ${activeProfile?.board || 'CBSE'}`
    : `Class ${activeProfile?.classLevel || 12} · Demo Mode`;

  return (
    <div className="min-h-screen bg-canvas text-ink flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen border-r border-border bg-surface">
        <div className="px-6 py-5 border-b border-border flex items-center justify-between">
          <Link to="/app" className="focus-visible:rounded-md">
            <BrandLogo size={28} />
          </Link>
        </div>

        <nav aria-label="Primary navigation" className="flex-1 px-4 py-5 space-y-1.5">
          <NavLink to="/app" end className={() => navItemClass(isHomeActive)}>
            <Home className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Home</span>
          </NavLink>

          <NavLink to="/app/practice" className={() => navItemClass(isPracticeActive)}>
            <Target className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Smart Practice</span>
          </NavLink>

          <NavLink to="/app/tests" className={() => navItemClass(isTestsActive)}>
            <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Tests</span>
          </NavLink>

          <NavLink to="/app/tests/new" className={() => navItemClass(isAddTestActive)}>
            <PlusCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Add a Test</span>
          </NavLink>

          <NavLink to="/app/profile" className={() => navItemClass(isProfileActive)}>
            <User className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Profile</span>
          </NavLink>
        </nav>

        <div className="p-4 border-t border-border space-y-3">
          <ThemeToggle className="w-full justify-start" />

          <Link
            to="/app/profile"
            className="block px-3 py-2.5 rounded-lg bg-sage/70 hover:bg-sage border border-border-sage transition-colors"
          >
            <p className="text-sm font-semibold text-ink truncate">
              {profileTitle}
            </p>
            <p className="text-xs text-ink-muted truncate">{profileSubtitle}</p>
          </Link>
        </div>
      </aside>

      {/* Mobile Top Bar */}
      <header className="lg:hidden flex items-center justify-between px-4 py-3 border-b border-border bg-surface">
        <Link to="/app" className="focus-visible:rounded-md">
          <BrandLogo size={26} />
        </Link>
        <ThemeToggle compact />
      </header>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 py-6 lg:py-9 pb-24 lg:pb-12">
          {children}
        </div>
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-16 bg-surface border-t border-border grid grid-cols-5 px-1"
      >
        <Link
          to="/app"
          className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium min-h-[44px] whitespace-nowrap ${
            isHomeActive ? 'text-forest-ink font-semibold' : 'text-ink-muted'
          }`}
        >
          <Home className="w-4 h-4" aria-hidden="true" />
          <span>Home</span>
        </Link>

        <Link
          to="/app/practice"
          className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium min-h-[44px] whitespace-nowrap ${
            isPracticeActive ? 'text-forest-ink font-semibold' : 'text-ink-muted'
          }`}
        >
          <Target className="w-4 h-4" aria-hidden="true" />
          <span>Practice</span>
        </Link>

        <Link
          to="/app/tests"
          className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium min-h-[44px] whitespace-nowrap ${
            isTestsActive ? 'text-forest-ink font-semibold' : 'text-ink-muted'
          }`}
        >
          <FileText className="w-4 h-4" aria-hidden="true" />
          <span>Tests</span>
        </Link>

        <Link
          to="/app/tests/new"
          className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium min-h-[44px] whitespace-nowrap ${
            isAddTestActive ? 'text-forest-ink font-semibold' : 'text-ink-muted'
          }`}
        >
          <PlusCircle className="w-4 h-4" aria-hidden="true" />
          <span>Add Test</span>
        </Link>

        <Link
          to="/app/profile"
          className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium min-h-[44px] whitespace-nowrap ${
            isProfileActive ? 'text-forest-ink font-semibold' : 'text-ink-muted'
          }`}
        >
          <User className="w-4 h-4" aria-hidden="true" />
          <span>Profile</span>
        </Link>
      </nav>
    </div>
  );
}
