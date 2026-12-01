import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import { getAuth, connectAuthEmulator, type Auth } from 'firebase/auth';
import { getFirestore, connectFirestoreEmulator, type Firestore } from 'firebase/firestore';
import { getStorage, connectStorageEmulator, type FirebaseStorage } from 'firebase/storage';
import { getFunctions, connectFunctionsEmulator, type Functions } from 'firebase/functions';
import { initializeAppCheck, ReCaptchaV3Provider } from 'firebase/app-check';
import { APP_ENV } from '@/config/env';

interface FirebaseClients {
  app: FirebaseApp;
  auth: Auth;
  db: Firestore;
  storage: FirebaseStorage;
  functions: Functions;
}

let cachedClients: FirebaseClients | null = null;

export function getFirebaseClients(): FirebaseClients | null {
  if (!APP_ENV.isFirebaseConfigured) {
    return null;
  }
  if (cachedClients) return cachedClients;

  const app = getApps().length > 0 ? getApps()[0] : initializeApp(APP_ENV.firebaseConfig);
  const auth = getAuth(app);
  const db = getFirestore(app);
  const storage = getStorage(app);
  const functions = getFunctions(app);

  if (typeof window !== 'undefined' && APP_ENV.appCheckSiteKey) {
    try {
      initializeAppCheck(app, {
        provider: new ReCaptchaV3Provider(APP_ENV.appCheckSiteKey),
        isTokenAutoRefreshEnabled: true,
      });
    } catch {
      // App Check initialization skipped when unavailable
    }
  }

  if (APP_ENV.useEmulators) {
    try {
      connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
      connectFirestoreEmulator(db, '127.0.0.1', 8080);
      connectStorageEmulator(storage, '127.0.0.1', 9199);
      connectFunctionsEmulator(functions, '127.0.0.1', 5001);
    } catch {
      // Emulators already connected
    }
  }

  cachedClients = { app, auth, db, storage, functions };
  return cachedClients;
}
