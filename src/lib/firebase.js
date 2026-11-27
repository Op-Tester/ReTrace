const FIREBASE_SDK_VERSION = '11.4.0';
const CDN_BASE = `https://www.gstatic.com/firebasejs/${FIREBASE_SDK_VERSION}`;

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
const debugTokenSetting = (import.meta.env.VITE_FIREBASE_APPCHECK_DEBUG_TOKEN || '').trim();

let servicesPromise = null;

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
    projectId: firebaseConfig.projectId || 'Not set',
    authDomain: firebaseConfig.authDomain || 'Not set',
    databaseId: '(default)',
    appCheckConfigured: Boolean(recaptchaSiteKey),
  };
}

export async function getFirebaseServices() {
  if (!isFirebaseConfigured()) {
    throw new Error(
      'Firebase configuration is missing. Set VITE_FIREBASE_* variables in .env.'
    );
  }

  if (!servicesPromise) {
    servicesPromise = (async () => {
      const [appMod, authMod, firestoreMod] = await Promise.all([
        import(/* @vite-ignore */ `${CDN_BASE}/firebase-app.js`),
        import(/* @vite-ignore */ `${CDN_BASE}/firebase-auth.js`),
        import(/* @vite-ignore */ `${CDN_BASE}/firebase-firestore.js`),
      ]);

      const app = appMod.getApps().length
        ? appMod.getApp()
        : appMod.initializeApp(firebaseConfig);

      let appCheck = null;
      if (recaptchaSiteKey) {
        if (debugTokenSetting) {
          self.FIREBASE_APPCHECK_DEBUG_TOKEN =
            debugTokenSetting === 'true' ? true : debugTokenSetting;
        }
        const appCheckMod = await import(
          /* @vite-ignore */ `${CDN_BASE}/firebase-app-check.js`
        );
        appCheck = appCheckMod.initializeAppCheck(app, {
          provider: new appCheckMod.ReCaptchaEnterpriseProvider(recaptchaSiteKey),
          isTokenAutoRefreshEnabled: true,
        });
      }

      const auth = authMod.getAuth(app);
      const googleProvider = new authMod.GoogleAuthProvider();
      googleProvider.setCustomParameters({ prompt: 'select_account' });

      // Connect exclusively to the existing default Firestore database
      const db = firestoreMod.getFirestore(app);

      return {
        app,
        auth,
        db,
        appCheck,
        googleProvider,
        authMod,
        firestoreMod,
      };
    })().catch((err) => {
      servicesPromise = null;
      throw err;
    });
  }

  return servicesPromise;
}
