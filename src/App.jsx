import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { PracticeProvider } from './context/PracticeContext';
import { ProfileProvider } from './context/ProfileContext';
import { TestsProvider } from './context/TestsContext';
import { ThemeProvider } from './context/ThemeContext';
import AppRoutes from './routes/AppRoutes';

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <ProfileProvider>
          <TestsProvider>
            <PracticeProvider>
              <BrowserRouter>
                <AppRoutes />
              </BrowserRouter>
            </PracticeProvider>
          </TestsProvider>
        </ProfileProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
