export interface AppEnvironment {
  firebaseConfig: {
    apiKey: string;
    authDomain: string;
    projectId: string;
    storageBucket: string;
    messagingSenderId: string;
    appId: string;
    measurementId?: string;
  };
  appCheckSiteKey: string;
  useEmulators: boolean;
  isFirebaseConfigured: boolean;
  razorpayKeyId: string;
  paymentMode: 'sandbox' | 'live';
  appBaseUrl: string;
}

const env = import.meta.env || ({} as Record<string, string>);

const apiKey = env.VITE_FIREBASE_API_KEY || '';
const projectId = env.VITE_FIREBASE_PROJECT_ID || '';
const appId = env.VITE_FIREBASE_APP_ID || '';

export const APP_ENV: AppEnvironment = {
  firebaseConfig: {
    apiKey,
    authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || '',
    projectId,
    storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || '',
    messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
    appId,
    measurementId: env.VITE_FIREBASE_MEASUREMENT_ID || undefined,
  },
  appCheckSiteKey: env.VITE_FIREBASE_APP_CHECK_SITE_KEY || '',
  useEmulators: env.VITE_USE_FIREBASE_EMULATOR === 'true',
  isFirebaseConfigured: Boolean(apiKey && projectId && appId),
  razorpayKeyId: env.VITE_RAZORPAY_KEY_ID || '',
  paymentMode: env.VITE_PAYMENT_MODE === 'live' ? 'live' : 'sandbox',
  appBaseUrl:
    env.VITE_APP_URL ||
    (typeof window !== 'undefined' ? window.location.origin + window.location.pathname.replace(/\/$/, '') : 'http://localhost:5173'),
};
