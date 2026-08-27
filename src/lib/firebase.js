// Firebase project connection.
//
// LifeOS needs a Firebase project with:
//   1. Authentication → Sign-in method → Email/Password enabled (and
//      Google, if you want the "Continue with Google" button to work).
//   2. Firestore Database created (production mode is fine — the rules in
//      firestore.rules at the project root lock every document to its owner).
//
// Copy .env.example to .env and paste in the config values from
// Firebase Console → Project settings → General → Your apps → SDK setup.
// Vite only exposes variables prefixed with VITE_ to the client, which is
// why every key below uses that prefix.

import { initializeApp, getApps } from "firebase/app";
import { getAuth, GoogleAuthProvider, browserLocalPersistence, setPersistence } from "firebase/auth";
import { initializeFirestore, persistentLocalCache, persistentSingleTabManager, getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

// True once real project credentials are in .env — lets the UI show a
// friendly setup notice on the auth pages instead of crashing when they
// haven't been supplied yet.
export const isFirebaseConfigured = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId);

export const app = isFirebaseConfigured ? getApps()[0] || initializeApp(firebaseConfig) : null;
export const auth = isFirebaseConfigured ? getAuth(app) : null;

// Firestore with persistent (IndexedDB) offline cache: reads work instantly
// from cache, writes made while offline are queued automatically and flushed
// the moment connectivity returns — this is what satisfies "never lose data
// because of a temporary network failure" without any hand-rolled queue.
// Falls back to plain in-memory Firestore if the browser can't support it
// (e.g. some private-browsing modes, or a second tab already holding the
// persistence lock).
function makeFirestore() {
  try {
    return initializeFirestore(app, {
      localCache: persistentLocalCache({ tabManager: persistentSingleTabManager({}) }),
    });
  } catch (e) {
    console.warn("LifeOS: offline persistence unavailable, falling back to in-memory Firestore", e);
    return getFirestore(app);
  }
}

export const db = isFirebaseConfigured ? makeFirestore() : null;
export const googleProvider = isFirebaseConfigured ? new GoogleAuthProvider() : null;

// Keeps users logged in until they explicitly log out, and restores their
// session automatically when they revisit the app.
if (isFirebaseConfigured) {
  setPersistence(auth, browserLocalPersistence).catch(() => {});
}
