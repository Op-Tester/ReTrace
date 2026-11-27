import { getFirebasePublicMeta, getFirebaseServices } from './firebase';

export async function runFirestoreReadWriteVerification(user) {
  const meta = getFirebasePublicMeta();

  if (!meta.configured) {
    return {
      ok: false,
      step: 'config',
      message: 'Firebase environment variables are not configured.',
      details: meta,
    };
  }

  if (!user) {
    return {
      ok: false,
      step: 'auth',
      message:
        'Sign in with Email/Password or Google first so Firestore security rules can verify your user identity.',
      details: meta,
    };
  }

  try {
    const { db, firestoreMod } = await getFirebaseServices();
    const { doc, setDoc, getDoc, serverTimestamp } = firestoreMod;

    const verificationRef = doc(db, 'users', user.uid, '_verification', 'connection_check');
    const nonce = `rt-${Date.now().toString(36)}`;

    await setDoc(verificationRef, {
      projectId: meta.projectId,
      uid: user.uid,
      nonce,
      verifiedAt: serverTimestamp(),
    });

    const snapshot = await getDoc(verificationRef);
    if (!snapshot.exists()) {
      return {
        ok: false,
        step: 'read',
        message: 'Document was written, but could not be read back from Firestore.',
        details: meta,
      };
    }

    const data = snapshot.data();
    return {
      ok: data?.nonce === nonce,
      step: 'complete',
      message: `Connected to Firestore (${meta.projectId} · ${meta.databaseId}). Sample document write and read succeeded.`,
      docPath: `users/${user.uid}/_verification/connection_check`,
      nonce: data?.nonce,
      details: meta,
    };
  } catch (error) {
    const code = error?.code || 'unknown';
    let hint = error?.message || 'Unable to verify Firestore connection.';

    if (code === 'permission-denied') {
      hint =
        'Firestore rejected the write/read (permission-denied). Check your Firestore Security Rules in Firebase Console to allow authenticated users access to users/{userId}/...';
    } else if (code === 'failed-precondition' || code === 'unavailable') {
      hint =
        'Could not reach Firestore or App Check verification failed. Confirm App Check debug token or reCAPTCHA Enterprise site key.';
    }

    return {
      ok: false,
      step: 'firestore',
      code,
      message: hint,
      details: meta,
    };
  }
}
