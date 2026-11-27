import { createContext, useContext, useState } from 'react';
import { INITIAL_SAMPLE_TESTS } from '../data/sampleTests';

const TestsContext = createContext(null);

export function TestsProvider({ children }) {
  const [tests, setTests] = useState(INITIAL_SAMPLE_TESTS);

  const addTest = (newTestInput) => {
    const slug = (newTestInput.subject || 'test')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-');
    const id = `${slug}-${Date.now().toString(36)}`;
    const createdTest = {
      ...newTestInput,
      id,
    };
    setTests((prev) => [createdTest, ...prev]);
    return createdTest;
  };

  const getTestById = (testId) => {
    return tests.find((item) => item.id === testId) || null;
  };

  return (
    <TestsContext.Provider value={{ tests, addTest, getTestById }}>
      {children}
    </TestsContext.Provider>
  );
}

export function useTests() {
  const ctx = useContext(TestsContext);
  if (!ctx) {
    throw new Error('useTests must be used inside TestsProvider');
  }
  return ctx;
}
