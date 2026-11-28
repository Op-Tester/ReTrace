import { useEffect, useRef } from 'react';
import {
  Navigate,
  Outlet,
  Route,
  Routes,
  useLocation,
  useNavigationType,
} from 'react-router-dom';
import AppShell from '../components/AppShell';
import BrandLogo from '../components/BrandLogo';
import { useAuth } from '../context/AuthContext';
import { useProfile } from '../context/ProfileContext';
import AddTestPage from '../pages/AddTestPage';
import ChangePasswordPage from '../pages/ChangePasswordPage';
import DashboardPage from '../pages/DashboardPage';
import LandingLoginPage from '../pages/LandingLoginPage';
import OnboardingPage from '../pages/OnboardingPage';
import PracticeSessionPage from '../pages/PracticeSessionPage';
import ProfilePage from '../pages/ProfilePage';
import SmartPracticePage from '../pages/SmartPracticePage';
import TestAnalysisPage from '../pages/TestAnalysisPage';
import TestsListPage from '../pages/TestsListPage';

function ScrollToTopManager() {
  const { pathname } = useLocation();
  const navigationType = useNavigationType();
  const prevPathnameRef = useRef(pathname);

  useEffect(() => {
    if (prevPathnameRef.current === pathname) return;
    prevPathnameRef.current = pathname;

    // Preserve browser back/forward scroll position on POP navigation
    if (navigationType === 'POP') return;

    const resetScrollContainers = () => {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
      if (document.documentElement) {
        document.documentElement.scrollTop = 0;
      }
      if (document.body) {
        document.body.scrollTop = 0;
      }
      const containers = document.querySelectorAll('main, [data-scroll-container]');
      containers.forEach((el) => {
        if (typeof el.scrollTop === 'number') {
          el.scrollTop = 0;
        }
      });
    };

    resetScrollContainers();
    const rafId = window.requestAnimationFrame(resetScrollContainers);
    return () => window.cancelAnimationFrame(rafId);
  }, [pathname, navigationType]);

  return null;
}

function AuthLoadingScreen({ message = 'Loading your ReTrace workspace...' }) {
  return (
    <div className="min-h-screen bg-canvas text-ink flex flex-col items-center justify-center px-4">
      <div className="space-y-4 text-center">
        <BrandLogo size={32} className="justify-center" />
        <p className="text-sm text-ink-muted">{message}</p>
      </div>
    </div>
  );
}

function OnboardingRouteGuard() {
  const { user, authReady } = useAuth();
  const { profile, isProfileReady, profileError } = useProfile();

  if (!authReady || (user && !isProfileReady)) {
    return <AuthLoadingScreen message="Checking your student profile..." />;
  }

  if (!user) {
    return <Navigate to="/" replace />;
  }

  if (!profileError && profile?.onboardingCompleted === true) {
    return <Navigate to="/app" replace />;
  }

  return <OnboardingPage />;
}

function WorkspaceLayout() {
  const { user, authReady } = useAuth();
  const { profile, isProfileReady, profileError } = useProfile();

  if (!authReady || (user && !isProfileReady)) {
    return <AuthLoadingScreen message="Checking your student profile..." />;
  }

  // Redirect authenticated users with incomplete profile (or blocked profile check) to onboarding
  if (user && (profileError || !profile || profile.onboardingCompleted !== true)) {
    return <Navigate to="/onboarding" replace />;
  }

  return (
    <AppShell>
      <Outlet />
    </AppShell>
  );
}

export default function AppRoutes() {
  return (
    <>
      <ScrollToTopManager />
      <Routes>
        <Route path="/" element={<LandingLoginPage />} />
        <Route path="/onboarding" element={<OnboardingRouteGuard />} />

        <Route path="/app" element={<WorkspaceLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="practice" element={<SmartPracticePage />} />
          <Route path="practice/session/:sessionId" element={<PracticeSessionPage />} />
          <Route path="tests" element={<TestsListPage />} />
          <Route path="tests/new" element={<AddTestPage />} />
          <Route path="tests/:testId" element={<TestAnalysisPage />} />
          <Route path="tests/:testId/edit" element={<AddTestPage />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route path="account/password" element={<ChangePasswordPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
