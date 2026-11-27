import { createContext, useContext, useEffect, useState } from 'react';
import { INITIAL_SAMPLE_TESTS } from '../data/sampleTests';
import { getFirebaseServices } from '../lib/firebase';
import { useAuth } from './AuthContext';

const TestsContext = createContext(null);

export function TestsProvider({ children }) {
  const { user, authReady } = useAuth();
  const [tests, setTests] = useState(INITIAL_SAMPLE_TESTS);
  const [loadingTests, setLoadingTests] = useState(false);
  const [firestoreError, setFirestoreError] = useState('');

  useEffect(() => {
    if (!authReady) return undefined;

    if (!user) {
      setTests(INITIAL_SAMPLE_TESTS);
      setFirestoreError('');
      setLoadingTests(false);
      return undefined;
    }

    let cancelled = false;
    setLoadingTests(true);
    setFirestoreError('');

    (async () => {
      try {
        const { db, firestoreMod } = await getFirebaseServices();
        const { collection, getDocs, orderBy, query } = firestoreMod;
        const testsRef = collection(db, 'users', user.uid, 'tests');
        const q = query(testsRef, orderBy('date', 'desc'));
        const snapshot = await getDocs(q);
        if (cancelled) return;

        const loaded = snapshot.docs.map((docSnap) => ({
          id: docSnap.id,
          ...docSnap.data(),
        }));
        setTests(loaded);
      } catch (err) {
        if (cancelled) return;
        setFirestoreError(
          err?.code === 'permission-denied'
            ? 'Firestore security rules denied reading your tests collection.'
            : err?.message || 'Unable to load tests from Firestore.'
        );
      } finally {
        if (!cancelled) {
          setLoadingTests(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [user, authReady]);

  const addTest = async (newTestInput) => {
    if (user) {
      try {
        const { db, firestoreMod } = await getFirebaseServices();
        const { addDoc, collection, serverTimestamp } = firestoreMod;
        const testsRef = collection(db, 'users', user.uid, 'tests');
        const payload = {
          ...newTestInput,
          uid: user.uid,
          createdAt: serverTimestamp(),
        };
        const docRef = await addDoc(testsRef, payload);
        const createdTest = {
          ...newTestInput,
          id: docRef.id,
        };
        setTests((prev) => [createdTest, ...prev]);
        setFirestoreError('');
        return createdTest;
      } catch (err) {
        const msg =
          err?.code === 'permission-denied'
            ? 'Firestore permission denied when saving test. Check security rules for users/{uid}/tests.'
            : err?.message || 'Failed to save test to Firestore.';
        setFirestoreError(msg);
        throw new Error(msg);
      }
    }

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
    <TestsContext.Provider
      value={{
        tests,
        loadingTests,
        firestoreError,
        addTest,
        getTestById,
      }}
    >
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
