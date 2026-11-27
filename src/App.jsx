import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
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
            <BrowserRouter>
              <AppRoutes />
            </BrowserRouter>
          </TestsProvider>
        </ProfileProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
