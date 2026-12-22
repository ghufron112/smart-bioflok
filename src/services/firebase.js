import { initializeApp, getApps } from 'firebase/app';
import { getDatabase, ref, onValue, set } from 'firebase/database';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '',
};

let dbInstance = null;

export function isClientFirebaseConfigured() {
  return Boolean(firebaseConfig.databaseURL && firebaseConfig.apiKey);
}

export function getFirebaseDb() {
  if (!isClientFirebaseConfigured()) return null;
  if (!dbInstance) {
    const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
    dbInstance = getDatabase(app);
  }
  return dbInstance;
}

export function subscribeFirebaseNode(path, callback) {
  const db = getFirebaseDb();
  if (!db) return () => {};
  const nodeRef = ref(db, path);
  return onValue(nodeRef, (snapshot) => {
    callback(snapshot.val());
  });
}

export async function writeFirebaseNode(path, data) {
  const db = getFirebaseDb();
  if (!db) return false;
  await set(ref(db, path), data);
  return true;
}
