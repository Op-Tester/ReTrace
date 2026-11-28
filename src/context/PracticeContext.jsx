import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { getFirebaseServices } from '../lib/firebase';
import { computeSessionSummaryMetrics } from '../utils/practiceAnalytics';
import { useAuth } from './AuthContext';

const PracticeContext = createContext(null);
const DEMO_PRACTICE_STORAGE_KEY = 'retrace-demo-practice-sessions';

function loadDemoSessions() {
  try {
    const raw = sessionStorage.getItem(DEMO_PRACTICE_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveDemoSessions(sessions) {
  try {
    sessionStorage.setItem(DEMO_PRACTICE_STORAGE_KEY, JSON.stringify(sessions));
  } catch {
    // Ignore sessionStorage quota issues
  }
}

function formatPracticeFirestoreError(err, actionLabel) {
  const code = err?.code || '';
  if (code === 'permission-denied') {
    return `Firestore security rules denied ${actionLabel} for users/{uid}/practiceSessions. Publish the practiceSessions security rule in Firebase Console and retry.`;
  }
  if (code === 'unavailable' || code === 'failed-precondition') {
    return `Network or Firestore connection issue while ${actionLabel}. Please check your connection and try again.`;
  }
  return err?.message || `Failed during ${actionLabel}.`;
}

function sortSessionsNewestFirst(list) {
  return [...list].sort((a, b) => {
    const timeA = String(a.startedAtIso || '');
    const timeB = String(b.startedAtIso || '');
    return timeB.localeCompare(timeA);
  });
}

export function PracticeProvider({ children }) {
  const { user, authReady } = useAuth();
  const [sessions, setSessions] = useState([]);
  const [loadingSessions, setLoadingSessions] = useState(true);
  const [practiceFirestoreError, setPracticeFirestoreError] = useState('');
  const sessionsRef = useRef([]);

  useEffect(() => {
    sessionsRef.current = sessions;
  }, [sessions]);

  const loadAuthenticatedSessions = useCallback(async (activeUser) => {
    if (!activeUser) return;
    setLoadingSessions(true);
    setPracticeFirestoreError('');

    try {
      const { db, firestoreMod } = await getFirebaseServices();
      const { collection, getDocs, orderBy, query } = firestoreMod;
      const colRef = collection(db, 'users', activeUser.uid, 'practiceSessions');
      const q = query(colRef, orderBy('createdAt', 'desc'));
      const snapshot = await getDocs(q);

      const loaded = snapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ...docSnap.data(),
      }));
      setSessions(sortSessionsNewestFirst(loaded));
    } catch (err) {
      setSessions([]);
      setPracticeFirestoreError(
        formatPracticeFirestoreError(err, 'loading practice sessions')
      );
    } finally {
      setLoadingSessions(false);
    }
  }, []);

  useEffect(() => {
    if (!authReady) {
      setLoadingSessions(true);
      return undefined;
    }

    if (!user) {
      setSessions(sortSessionsNewestFirst(loadDemoSessions()));
      setPracticeFirestoreError('');
      setLoadingSessions(false);
      return undefined;
    }

    let cancelled = false;
    setSessions([]);
    setLoadingSessions(true);
    setPracticeFirestoreError('');

    (async () => {
      try {
        const { db, firestoreMod } = await getFirebaseServices();
        const { collection, getDocs, orderBy, query } = firestoreMod;
        const colRef = collection(db, 'users', user.uid, 'practiceSessions');
        const q = query(colRef, orderBy('createdAt', 'desc'));
        const snapshot = await getDocs(q);
        if (cancelled) return;

        const loaded = snapshot.docs.map((docSnap) => ({
          id: docSnap.id,
          ...docSnap.data(),
        }));
        setSessions(sortSessionsNewestFirst(loaded));
      } catch (err) {
        if (cancelled) return;
        setSessions([]);
        setPracticeFirestoreError(
          formatPracticeFirestoreError(err, 'loading practice sessions')
        );
      } finally {
        if (!cancelled) {
          setLoadingSessions(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [user, authReady]);

  const createPracticeSession = useCallback(
    async (sessionInput) => {
      const nowIso = new Date().toISOString();
      const questions = Array.isArray(sessionInput.questions)
        ? sessionInput.questions
        : [];
      const metrics = computeSessionSummaryMetrics(questions, {});

      const baseRecord = {
        board: sessionInput.board || 'CBSE',
        classLevel: Number(sessionInput.classLevel || 12),
        stream: sessionInput.stream || null,
        subject: sessionInput.subject,
        chapters: Array.isArray(sessionInput.chapters) ? sessionInput.chapters : [],
        practiceMode: sessionInput.practiceMode || 'custom',
        isPersonalized: Boolean(sessionInput.isPersonalized),
        personalizationLabel: sessionInput.isPersonalized
          ? 'Personalized Practice'
          : 'General Practice',
        questionCount: questions.length,
        requestedFormats: Array.isArray(sessionInput.requestedFormats)
          ? sessionInput.requestedFormats
          : [],
        recommendationReasons: Array.isArray(sessionInput.recommendationReasons)
          ? sessionInput.recommendationReasons
          : [],
        targetMistakeCategories: Array.isArray(sessionInput.targetMistakeCategories)
          ? sessionInput.targetMistakeCategories
          : [],
        sourceTestIds: Array.isArray(sessionInput.sourceTestIds)
          ? sessionInput.sourceTestIds
          : [],
        modelName: sessionInput.modelName,
        qualityReview: sessionInput.qualityReview || {
          reviewed: true,
          passed: true,
          note: '',
        },
        questions,
        responses: {},
        marksAwarded: 0,
        totalMaxMarks: metrics.totalMaxMarks,
        attemptedMaxMarks: 0,
        accuracy: null,
        answeredCount: 0,
        unansweredCount: questions.length,
        status: 'in_progress',
        startedAtIso: nowIso,
        completedAtIso: null,
      };

      if (user) {
        try {
          const { db, firestoreMod } = await getFirebaseServices();
          const { collection, doc, serverTimestamp, setDoc } = firestoreMod;
          const colRef = collection(db, 'users', user.uid, 'practiceSessions');
          const sessionDocRef = sessionInput.sessionId
            ? doc(db, 'users', user.uid, 'practiceSessions', sessionInput.sessionId)
            : doc(colRef);

          const firestorePayload = {
            ...baseRecord,
            uid: user.uid,
            startedAt: serverTimestamp(),
            completedAt: null,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };

          await setDoc(sessionDocRef, firestorePayload);

          const createdLocal = {
            ...baseRecord,
            uid: user.uid,
            id: sessionDocRef.id,
          };

          setSessions((prev) =>
            sortSessionsNewestFirst([
              createdLocal,
              ...prev.filter((item) => item.id !== createdLocal.id),
            ])
          );
          setPracticeFirestoreError('');
          return createdLocal;
        } catch (err) {
          const msg = formatPracticeFirestoreError(
            err,
            'creating this practice session'
          );
          setPracticeFirestoreError(msg);
          throw new Error(msg);
        }
      }

      const demoId =
        sessionInput.sessionId || `demo-sp-${Date.now().toString(36)}`;
      const createdDemo = {
        ...baseRecord,
        id: demoId,
        isDemo: true,
      };

      setSessions((prev) => {
        const next = sortSessionsNewestFirst([
          createdDemo,
          ...prev.filter((item) => item.id !== createdDemo.id),
        ]);
        saveDemoSessions(next);
        return next;
      });
      return createdDemo;
    },
    [user]
  );

  const saveQuestionResponse = useCallback(
    async (sessionId, questionId, responseEntry) => {
      if (!sessionId || !questionId) {
        throw new Error('Session ID and Question ID are required to save an answer.');
      }

      const currentSession = sessionsRef.current.find((s) => s.id === sessionId);
      if (!currentSession) {
        throw new Error('Practice session not found in memory.');
      }

      const nextResponses = {
        ...(currentSession.responses || {}),
        [questionId]: responseEntry,
      };
      const metrics = computeSessionSummaryMetrics(
        currentSession.questions || [],
        nextResponses
      );
      const nextStatus =
        currentSession.status === 'completed' ? 'completed' : 'in_progress';

      if (user) {
        try {
          const { db, firestoreMod } = await getFirebaseServices();
          const { doc, serverTimestamp, updateDoc } = firestoreMod;
          const sessionRef = doc(db, 'users', user.uid, 'practiceSessions', sessionId);

          await updateDoc(sessionRef, {
            [`responses.${questionId}`]: responseEntry,
            marksAwarded: metrics.marksAwarded,
            totalMaxMarks: metrics.totalMaxMarks,
            attemptedMaxMarks: metrics.attemptedMaxMarks,
            accuracy: metrics.accuracy,
            answeredCount: metrics.answeredCount,
            unansweredCount: metrics.unansweredCount,
            updatedAt: serverTimestamp(),
          });

          setPracticeFirestoreError('');
        } catch (err) {
          const msg = formatPracticeFirestoreError(err, 'saving your submitted answer');
          setPracticeFirestoreError(msg);
          throw new Error(msg);
        }
      }

      const updatedSession = {
        ...currentSession,
        responses: nextResponses,
        marksAwarded: metrics.marksAwarded,
        totalMaxMarks: metrics.totalMaxMarks,
        attemptedMaxMarks: metrics.attemptedMaxMarks,
        accuracy: metrics.accuracy,
        answeredCount: metrics.answeredCount,
        unansweredCount: metrics.unansweredCount,
        status: nextStatus,
      };

      setSessions((prev) => {
        const next = prev.map((item) =>
          item.id === sessionId ? updatedSession : item
        );
        if (!user) {
          saveDemoSessions(next);
        }
        return next;
      });

      return updatedSession;
    },
    [user]
  );

  const completePracticeSession = useCallback(
    async (sessionId) => {
      if (!sessionId) {
        throw new Error('Session ID is required to complete a session.');
      }

      const currentSession = sessionsRef.current.find((s) => s.id === sessionId);
      if (!currentSession) {
        throw new Error('Practice session not found.');
      }

      const completedIso = new Date().toISOString();
      const metrics = computeSessionSummaryMetrics(
        currentSession.questions || [],
        currentSession.responses || {}
      );

      // For completed sessions, final session accuracy is marksAwarded / totalMaxMarks (when answered > 0)
      const finalAccuracy =
        metrics.answeredCount > 0 && metrics.totalMaxMarks > 0
          ? Math.round((metrics.marksAwarded / metrics.totalMaxMarks) * 1000) / 10
          : null;

      if (user) {
        try {
          const { db, firestoreMod } = await getFirebaseServices();
          const { doc, serverTimestamp, updateDoc } = firestoreMod;
          const sessionRef = doc(db, 'users', user.uid, 'practiceSessions', sessionId);

          await updateDoc(sessionRef, {
            status: 'completed',
            marksAwarded: metrics.marksAwarded,
            totalMaxMarks: metrics.totalMaxMarks,
            attemptedMaxMarks: metrics.attemptedMaxMarks,
            accuracy: finalAccuracy,
            answeredCount: metrics.answeredCount,
            unansweredCount: metrics.unansweredCount,
            completedAt: serverTimestamp(),
            completedAtIso: completedIso,
            updatedAt: serverTimestamp(),
          });

          setPracticeFirestoreError('');
        } catch (err) {
          const msg = formatPracticeFirestoreError(err, 'completing this session');
          setPracticeFirestoreError(msg);
          throw new Error(msg);
        }
      }

      const completedSession = {
        ...currentSession,
        status: 'completed',
        marksAwarded: metrics.marksAwarded,
        totalMaxMarks: metrics.totalMaxMarks,
        attemptedMaxMarks: metrics.attemptedMaxMarks,
        accuracy: finalAccuracy,
        answeredCount: metrics.answeredCount,
        unansweredCount: metrics.unansweredCount,
        completedAtIso: completedIso,
      };

      setSessions((prev) => {
        const next = prev.map((item) =>
          item.id === sessionId ? completedSession : item
        );
        if (!user) {
          saveDemoSessions(next);
        }
        return next;
      });

      return completedSession;
    },
    [user]
  );

  const getSessionById = useCallback(
    (sessionId) => sessions.find((item) => item.id === sessionId) || null,
    [sessions]
  );

  const fetchSessionById = useCallback(
    async (sessionId) => {
      if (!sessionId) return null;
      const existing = sessionsRef.current.find((item) => item.id === sessionId);
      if (existing) return existing;

      if (!user) {
        const demo = loadDemoSessions();
        return demo.find((item) => item.id === sessionId) || null;
      }

      try {
        const { db, firestoreMod } = await getFirebaseServices();
        const { doc, getDoc } = firestoreMod;
        const docRef = doc(db, 'users', user.uid, 'practiceSessions', sessionId);
        const snap = await getDoc(docRef);
        if (!snap.exists()) return null;

        const loaded = { id: snap.id, ...snap.data() };
        setSessions((prev) =>
          sortSessionsNewestFirst([
            loaded,
            ...prev.filter((item) => item.id !== loaded.id),
          ])
        );
        return loaded;
      } catch (err) {
        const msg = formatPracticeFirestoreError(err, 'loading this practice session');
        setPracticeFirestoreError(msg);
        throw new Error(msg);
      }
    },
    [user]
  );

  const refreshSessions = useCallback(() => {
    if (user) {
      return loadAuthenticatedSessions(user);
    }
    setSessions(sortSessionsNewestFirst(loadDemoSessions()));
    return Promise.resolve();
  }, [user, loadAuthenticatedSessions]);

  return (
    <PracticeContext.Provider
      value={{
        sessions,
        loadingSessions,
        practiceFirestoreError,
        createPracticeSession,
        saveQuestionResponse,
        completePracticeSession,
        getSessionById,
        fetchSessionById,
        refreshSessions,
      }}
    >
      {children}
    </PracticeContext.Provider>
  );
}

export function usePractice() {
  const ctx = useContext(PracticeContext);
  if (!ctx) {
    throw new Error('usePractice must be used inside PracticeProvider');
  }
  return ctx;
}
