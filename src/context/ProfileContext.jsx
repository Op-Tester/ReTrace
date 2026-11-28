import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  deduplicateSubjectsList,
  DEMO_PROFILE,
  resolveCustomSubjects,
} from '../data/subjectCatalogue';
import { getFirebaseServices } from '../lib/firebase';
import { useAuth } from './AuthContext';

const ProfileContext = createContext(null);

export function ProfileProvider({ children }) {
  const { user, authReady } = useAuth();

  const [profile, setProfile] = useState(null);
  const [loadedUid, setLoadedUid] = useState(null);
  const [profileError, setProfileError] = useState('');
  const [profileErrorCode, setProfileErrorCode] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  // Separate demo profile so Demo Mode never touches Firestore
  const [demoProfile, setDemoProfile] = useState(DEMO_PROFILE);

  const normalizeLoadedProfile = (data) => {
    if (!data) return null;
    const subjects = deduplicateSubjectsList(data.subjects || []);
    const customSubjects = resolveCustomSubjects(
      subjects,
      data.customSubjects,
      data.classLevel || 12
    );
    return {
      ...data,
      subjects,
      customSubjects,
    };
  };

  const fetchProfile = useCallback(async (activeUser) => {
    if (!activeUser) {
      setProfile(null);
      setLoadedUid(null);
      setProfileError('');
      setProfileErrorCode('');
      return;
    }

    setProfileError('');
    setProfileErrorCode('');

    try {
      const { db, firestoreMod } = await getFirebaseServices();
      const { doc, getDoc } = firestoreMod;
      const profileRef = doc(db, 'users', activeUser.uid);
      const snapshot = await getDoc(profileRef);

      if (snapshot.exists()) {
        setProfile(normalizeLoadedProfile(snapshot.data()));
      } else {
        setProfile(null);
      }
      setLoadedUid(activeUser.uid);
    } catch (err) {
      const code = err?.code || '';
      setProfileErrorCode(code);
      if (code === 'permission-denied') {
        setProfileError(
          'Firestore denied access to your profile document (users/{uid}). Publish the Firestore security rule for users/{userId} in Firebase Console and retry.'
        );
      } else {
        setProfileError(err?.message || 'Unable to load your student profile.');
      }
      setLoadedUid(activeUser.uid);
    }
  }, []);

  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      setProfile(null);
      setLoadedUid(null);
      setProfileError('');
      setProfileErrorCode('');
      return;
    }
    fetchProfile(user);
  }, [user, authReady, fetchProfile]);

  const isProfileReady = !authReady ? false : !user || loadedUid === user.uid;

  const saveOnboardingProfile = async ({
    displayName,
    board,
    classLevel,
    stream,
    subjects,
    customSubjects,
    academicSession,
  }) => {
    if (!user) {
      throw new Error('Authentication required to save your onboarding profile.');
    }

    setSavingProfile(true);
    setProfileError('');
    setProfileErrorCode('');

    try {
      const { db, firestoreMod, auth, authMod } = await getFirebaseServices();
      const { doc, getDoc, setDoc, serverTimestamp } = firestoreMod;
      const profileRef = doc(db, 'users', user.uid);

      // Check existing document to avoid overwriting original createdAt
      const existing = await getDoc(profileRef);

      const cleanName = displayName.trim();
      const normalizedClass = Number(classLevel);
      const cleanStream = normalizedClass === 10 ? null : stream || 'Science';
      const cleanSubjects = deduplicateSubjectsList(subjects);
      const cleanCustomSubjects = resolveCustomSubjects(
        cleanSubjects,
        customSubjects !== undefined ? customSubjects : existing.data()?.customSubjects,
        normalizedClass
      );

      const payload = {
        displayName: cleanName,
        email: user.email || '',
        board: board || 'CBSE',
        classLevel: normalizedClass,
        stream: cleanStream,
        subjects: cleanSubjects,
        customSubjects: cleanCustomSubjects,
        academicSession: academicSession.trim(),
        onboardingCompleted: true,
        updatedAt: serverTimestamp(),
      };

      if (!existing.exists() || !existing.data()?.createdAt) {
        payload.createdAt = serverTimestamp();
      }

      await setDoc(profileRef, payload, { merge: true });

      if (auth.currentUser && cleanName && auth.currentUser.displayName !== cleanName) {
        try {
          await authMod.updateProfile(auth.currentUser, { displayName: cleanName });
        } catch {
          // Non-blocking profile displayName sync
        }
      }

      const savedLocal = {
        ...(existing.exists() ? existing.data() : {}),
        ...payload,
        createdAt: existing.exists() ? existing.data()?.createdAt || new Date() : new Date(),
        updatedAt: new Date(),
      };

      setProfile(savedLocal);
      setLoadedUid(user.uid);
      return savedLocal;
    } catch (err) {
      const code = err?.code || '';
      setProfileErrorCode(code);
      const msg =
        code === 'permission-denied'
          ? 'Firestore denied writing to users/{uid}. Publish the users/{userId} security rule in Firebase Console and try again.'
          : err?.message || 'Unable to save your profile.';
      setProfileError(msg);
      throw new Error(msg);
    } finally {
      setSavingProfile(false);
    }
  };

  const updateAcademicProfile = async (updates) => {
    if (!user) {
      const normalizedClass = Number(updates.classLevel ?? demoProfile.classLevel);
      const cleanSubjects = deduplicateSubjectsList(
        updates.subjects ?? demoProfile.subjects
      );
      const cleanCustomSubjects = resolveCustomSubjects(
        cleanSubjects,
        updates.customSubjects !== undefined
          ? updates.customSubjects
          : demoProfile.customSubjects,
        normalizedClass
      );
      const nextDemo = {
        ...demoProfile,
        ...updates,
        classLevel: normalizedClass,
        stream: normalizedClass === 10 ? null : updates.stream || demoProfile.stream || 'Science',
        subjects: cleanSubjects,
        customSubjects: cleanCustomSubjects,
      };
      setDemoProfile(nextDemo);
      return nextDemo;
    }

    return saveOnboardingProfile({
      displayName: updates.displayName ?? profile?.displayName ?? user.displayName ?? '',
      board: updates.board ?? profile?.board ?? 'CBSE',
      classLevel: updates.classLevel ?? profile?.classLevel ?? 12,
      stream: updates.stream ?? profile?.stream ?? null,
      subjects: updates.subjects ?? profile?.subjects ?? [],
      customSubjects:
        updates.customSubjects !== undefined
          ? updates.customSubjects
          : profile?.customSubjects ?? [],
      academicSession: updates.academicSession ?? profile?.academicSession ?? DEMO_PROFILE.academicSession,
    });
  };

  const retryProfileLoad = () => {
    if (user) {
      setLoadedUid(null);
      fetchProfile(user);
    }
  };

  const activeProfile = user ? profile : demoProfile;
  const needsOnboarding = Boolean(
    user && isProfileReady && !profileError && (!profile || profile.onboardingCompleted !== true)
  );

  return (
    <ProfileContext.Provider
      value={{
        profile,
        activeProfile,
        isProfileReady,
        profileError,
        profileErrorCode,
        savingProfile,
        needsOnboarding,
        saveOnboardingProfile,
        updateAcademicProfile,
        retryProfileLoad,
      }}
    >
      {children}
    </ProfileContext.Provider>
  );
}

export function useProfile() {
  const ctx = useContext(ProfileContext);
  if (!ctx) {
    throw new Error('useProfile must be used inside ProfileProvider');
  }
  return ctx;
}
