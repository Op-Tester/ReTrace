import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
import AppShell from '../components/AppShell';
import AddTestPage from '../pages/AddTestPage';
import DashboardPage from '../pages/DashboardPage';
import LandingLoginPage from '../pages/LandingLoginPage';
import ProfilePage from '../pages/ProfilePage';
import TestAnalysisPage from '../pages/TestAnalysisPage';
import TestsListPage from '../pages/TestsListPage';

function WorkspaceLayout() {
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

      <Route path="/app" element={<WorkspaceLayout />}>
        <Route index element={<DashboardPage />} />
        <Route path="tests" element={<TestsListPage />} />
        <Route path="tests/new" element={<AddTestPage />} />
        <Route path="tests/:testId" element={<TestAnalysisPage />} />
        <Route path="profile" element={<ProfilePage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
