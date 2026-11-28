import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  getToken as getAppCheckToken,
  initializeAppCheck,
  ReCaptchaEnterpriseProvider,
} from 'firebase/app-check';
import {
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updatePassword,
  updateProfile,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';

export const FIREBASE_SDK_VERSION = '13.4.0';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '',
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || '',
};

const recaptchaSiteKey = (import.meta.env.VITE_RECAPTCHA_ENTERPRISE_SITE_KEY || '').trim();

const authMod = {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  reauthenticateWithCredential,
  sendPasswordResetEmail,
  updatePassword,
  updateProfile,
  signInWithPopup,
  signOut,
};

const firestoreMod = {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  updateDoc,
  orderBy,
  query,
  serverTimestamp,
};

let cachedServices = null;
let appCheckInstance = null;

export function isFirebaseConfigured() {
  return Boolean(
    firebaseConfig.apiKey &&
      firebaseConfig.authDomain &&
      firebaseConfig.projectId &&
      firebaseConfig.appId
  );
}

export function getFirebasePublicMeta() {
  return {
    configured: isFirebaseConfigured(),
    sdkVersion: FIREBASE_SDK_VERSION,
    projectId: firebaseConfig.projectId || 'Not set',
    authDomain: firebaseConfig.authDomain || 'Not set',
    databaseId: '(default)',
    appCheckConfigured: Boolean(recaptchaSiteKey),
    appCheckProvider: recaptchaSiteKey ? 'reCAPTCHA Enterprise' : 'Not configured',
    debugTokenEnabled: false,
  };
}

function getOrInitializeApp() {
  return getApps().length ? getApp() : initializeApp(firebaseConfig);
}

function ensureAppCheck(app) {
  if (appCheckInstance) {
    return appCheckInstance;
  }
  if (!recaptchaSiteKey) {
    return null;
  }

  // Strictly initialize App Check with reCAPTCHA Enterprise (no debug token)
  appCheckInstance = initializeAppCheck(app, {
    provider: new ReCaptchaEnterpriseProvider(recaptchaSiteKey),
    isTokenAutoRefreshEnabled: true,
  });

  return appCheckInstance;
}

export async function getFirebaseServices() {
  if (!isFirebaseConfigured()) {
    throw new Error(
      'Firebase configuration is missing. Set VITE_FIREBASE_* variables in .env.'
    );
  }

  if (!cachedServices) {
    const app = getOrInitializeApp();

    // Initialize App Check before Auth, Firestore, or AI Logic services
    const appCheck = ensureAppCheck(app);
    const auth = getAuth(app);
    const googleProvider = new GoogleAuthProvider();
    googleProvider.setCustomParameters({ prompt: 'select_account' });

    // Connect exclusively to the existing default Firestore database
    const db = getFirestore(app);

    cachedServices = {
      app,
      auth,
      db,
      appCheck,
      googleProvider,
      authMod,
      firestoreMod,
    };
  }

  return cachedServices;
}

/**
 * Verifies that Firebase App Check is initialized with reCAPTCHA Enterprise
 * and able to mint or retrieve a valid App Check token before AI Logic calls.
 */
export async function verifyAppCheckToken() {
  const { appCheck } = await getFirebaseServices();
  if (!appCheck) {
    const err = new Error(
      'Firebase App Check is not initialized because VITE_RECAPTCHA_ENTERPRISE_SITE_KEY is missing.'
    );
    err.code = 'appCheck/not-configured';
    throw err;
  }

  const result = await getAppCheckToken(appCheck, false);
  if (!result?.token) {
    const err = new Error(
      'Firebase App Check returned an empty token from reCAPTCHA Enterprise.'
    );
    err.code = 'appCheck/empty-token';
    throw err;
  }

  return { verified: true };
}
