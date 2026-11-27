import { BrowserRouter } from 'react-router-dom';
import { TestsProvider } from './context/TestsContext';
import { ThemeProvider } from './context/ThemeContext';
import AppRoutes from './routes/AppRoutes';

export default function App() {
  return (
    <ThemeProvider>
      <TestsProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </TestsProvider>
    </ThemeProvider>
  );
}
