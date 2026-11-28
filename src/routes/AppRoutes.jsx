import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
import AppShell from '../components/AppShell';
import BrandLogo from '../components/BrandLogo';
import { useAuth } from '../context/AuthContext';
import { useProfile } from '../context/ProfileContext';
import AddTestPage from '../pages/AddTestPage';
import DashboardPage from '../pages/DashboardPage';
import LandingLoginPage from '../pages/LandingLoginPage';
import OnboardingPage from '../pages/OnboardingPage';
import PracticeSessionPage from '../pages/PracticeSessionPage';
import ProfilePage from '../pages/ProfilePage';
import SmartPracticePage from '../pages/SmartPracticePage';
import TestAnalysisPage from '../pages/TestAnalysisPage';
import TestsListPage from '../pages/TestsListPage';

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
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
