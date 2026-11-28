import { createContext, useContext, useEffect, useState } from 'react';
import { getFirebaseServices, isFirebaseConfigured } from '../lib/firebase';

const AuthContext = createContext(null);
const DEMO_STORAGE_KEY = 'retrace-demo-mode';

function mapAuthError(error) {
  const code = error?.code || '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password. Please check your credentials and try again.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead.';
    case 'auth/weak-password':
      return 'Password should be at least 6 characters long.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in popup was closed before completing.';
    case 'auth/popup-blocked':
      return 'Popup was blocked by your browser. Please allow popups for this site and try again.';
    case 'auth/unauthorized-domain':
      return `This hostname (${window.location.hostname}) is not listed in Firebase Authentication Authorized Domains.`;
    case 'auth/operation-not-allowed':
      return 'This sign-in provider is not enabled in Firebase Authentication.';
    default:
      return error?.message || 'Authentication request failed.';
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(!isFirebaseConfigured());
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [isDemoMode, setIsDemoMode] = useState(() => {
    try {
      return sessionStorage.getItem(DEMO_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (!isFirebaseConfigured()) {
      setAuthReady(true);
      return undefined;
    }

    let unsubscribe = () => {};
    let active = true;

    getFirebaseServices()
      .then(({ auth, authMod }) => {
        if (!active) return;
        unsubscribe = authMod.onAuthStateChanged(auth, (firebaseUser) => {
          setUser(firebaseUser || null);
          if (firebaseUser) {
            setIsDemoMode(false);
            try {
              sessionStorage.removeItem(DEMO_STORAGE_KEY);
            } catch {
              // Ignore storage error
            }
          }
          setAuthReady(true);
        });
      })
      .catch((err) => {
        if (!active) return;
        setAuthError(err?.message || 'Unable to initialize Firebase Authentication.');
        setAuthReady(true);
      });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const enterDemoMode = () => {
    setAuthError('');
    setIsDemoMode(true);
    try {
      sessionStorage.setItem(DEMO_STORAGE_KEY, 'true');
    } catch {
      // Ignore storage error
    }
  };

  const signInWithEmail = async (email, password) => {
    setAuthError('');
    setAuthBusy(true);
    try {
      const { auth, authMod } = await getFirebaseServices();
      const credential = await authMod.signInWithEmailAndPassword(
        auth,
        email.trim(),
        password
      );
      return credential.user;
    } catch (err) {
      const msg = mapAuthError(err);
      setAuthError(msg);
      throw new Error(msg);
    } finally {
      setAuthBusy(false);
    }
  };

  const signUpWithEmail = async (email, password, displayName) => {
    setAuthError('');
    setAuthBusy(true);
    try {
      const { auth, authMod } = await getFirebaseServices();
      const credential = await authMod.createUserWithEmailAndPassword(
        auth,
        email.trim(),
        password
      );
      if (displayName?.trim()) {
        await authMod.updateProfile(credential.user, {
          displayName: displayName.trim(),
        });
      }
      return credential.user;
    } catch (err) {
      const msg = mapAuthError(err);
      setAuthError(msg);
      throw new Error(msg);
    } finally {
      setAuthBusy(false);
    }
  };

  const signInWithGoogle = async () => {
    setAuthError('');
    setAuthBusy(true);
    try {
      const { auth, googleProvider, authMod } = await getFirebaseServices();
      const credential = await authMod.signInWithPopup(auth, googleProvider);
      return credential.user;
    } catch (err) {
      const msg = mapAuthError(err);
      setAuthError(msg);
      throw new Error(msg);
    } finally {
      setAuthBusy(false);
    }
  };

  const changeAccountPassword = async (currentPassword, newPassword) => {
    const { auth, authMod } = await getFirebaseServices();
    const currentUser = auth.currentUser;
    if (!currentUser || !currentUser.email) {
      throw new Error('You must be signed in with an email/password account to change your password.');
    }

    const hasPasswordProvider = (currentUser.providerData || []).some(
      (p) => p?.providerId === 'password'
    );
    if (!hasPasswordProvider) {
      throw new Error('Password change is only available for email/password accounts.');
    }

    try {
      const credential = authMod.EmailAuthProvider.credential(
        currentUser.email,
        currentPassword
      );
      await authMod.reauthenticateWithCredential(currentUser, credential);
      await authMod.updatePassword(currentUser, newPassword);
    } catch (err) {
      const code = err?.code || '';
      if (code === 'auth/wrong-password' || code === 'auth/invalid-credential') {
        throw new Error('Current password is incorrect.');
      }
      if (code === 'auth/weak-password') {
        throw new Error('New password should be at least 6 characters long.');
      }
      if (code === 'auth/requires-recent-login') {
        throw new Error('Please sign out and sign back in, then try changing your password again.');
      }
      if (code === 'auth/too-many-requests') {
        throw new Error('Too many attempts. Please wait a moment and try again.');
      }
      throw new Error(mapAuthError(err));
    }
  };

  const sendPasswordReset = async (targetEmail) => {
    const cleanEmail = String(targetEmail || '').trim();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      throw new Error('Please enter a valid email address.');
    }

    try {
      const { auth, authMod } = await getFirebaseServices();
      await authMod.sendPasswordResetEmail(auth, cleanEmail);
      return { sent: true, email: cleanEmail };
    } catch (err) {
      const code = err?.code || '';
      // Never disclose whether an account exists for the entered email
      if (code === 'auth/user-not-found') {
        return { sent: true, email: cleanEmail };
      }
      if (code === 'auth/invalid-email') {
        throw new Error('Please enter a valid email address.');
      }
      if (code === 'auth/too-many-requests') {
        throw new Error('Too many password reset requests. Please wait a few minutes and try again.');
      }
      if (code === 'auth/network-request-failed') {
        throw new Error('Network error while sending reset email. Please check your connection and try again.');
      }
      throw new Error('Unable to send password reset email right now. Please try again.');
    }
  };

  const signOutUser = async () => {
    setAuthError('');
    try {
      if (user) {
        const { auth, authMod } = await getFirebaseServices();
        await authMod.signOut(auth);
      }
    } finally {
      setIsDemoMode(false);
      try {
        sessionStorage.removeItem(DEMO_STORAGE_KEY);
      } catch {
        // Ignore storage error
      }
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        authBusy,
        authError,
        setAuthError,
        isDemoMode,
        enterDemoMode,
        signInWithEmail,
        signUpWithEmail,
        signInWithGoogle,
        changeAccountPassword,
        sendPasswordReset,
        signOutUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
