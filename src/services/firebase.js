import { initializeApp, getApps } from 'firebase/app';
import { getDatabase, ref, onValue, set } from 'firebase/database';

export const DEFAULT_FIREBASE_DB_URL =
  'https://smartbioflok-default-rtdb.asia-southeast1.firebasedatabase.app';

export const FIREBASE_DB_URL = (
  import.meta.env.VITE_FIREBASE_DATABASE_URL || DEFAULT_FIREBASE_DB_URL
).replace(/\/+$/, '');

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
  databaseURL: FIREBASE_DB_URL,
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

// ==================== DIRECT FIREBASE REST API (WORKS ON VERCEL & MOBILE) ====================

export async function fbRestGet(nodePath, queryString = '') {
  const cleanPath = String(nodePath).replace(/^\/+|\/+$/g, '');
  const url = `${FIREBASE_DB_URL}/${cleanPath}.json${queryString ? `?${queryString}` : ''}`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Firebase GET ${cleanPath} gagal (HTTP ${res.status})`);
  }
  return res.json();
}

export async function fbRestPut(nodePath, data) {
  const cleanPath = String(nodePath).replace(/^\/+|\/+$/g, '');
  const url = `${FIREBASE_DB_URL}/${cleanPath}.json`;
  const res = await fetch(url, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    throw new Error(`Firebase PUT ${cleanPath} gagal (HTTP ${res.status})`);
  }
  return res.json();
}

export function isJsonResponse(res) {
  const ct = res.headers.get('content-type') || '';
  return res.ok && ct.includes('application/json');
}

export function normalizeFirebaseReading(raw, fallbackId = null) {
  if (!raw || typeof raw !== 'object') return null;
  const recordedAt =
    raw.recordedAt ||
    (typeof raw.timestamp === 'number' && raw.timestamp > 1e12
      ? new Date(raw.timestamp).toISOString()
      : new Date().toISOString());

  return {
    id: raw.id || fallbackId || recordedAt,
    recordedAt,
    temperature: Number(raw.temperature ?? 28.5),
    ph: Number(raw.ph ?? 7.0),
    waterLevel: Number(raw.waterLevel ?? 70.0),
    roomTemp: Number(raw.roomTemp ?? 30.0),
    airHumidity: Number(raw.airHumidity ?? raw.humidity ?? 72.0),
    turbidity: Number(raw.turbidity ?? 0),
    source: raw.source || 'esp32',
    ipAddress: raw.ipAddress,
    firmwareVersion: raw.firmwareVersion,
    deviceName: raw.deviceName,
  };
}

export function computeWaterCondition(latest, settings = {}) {
  if (!latest) {
    return {
      status: 'Normal',
      message: 'Sistem bekerja dengan normal. Kualitas dan ketinggian air dalam batas aman.',
      issues: [],
    };
  }
  const tempMin = Number(settings.tempMin ?? 24.0);
  const tempMax = Number(settings.tempMax ?? 32.0);
  const phMin = Number(settings.phMin ?? 6.5);
  const phMax = Number(settings.phMax ?? 8.0);
  const minLevel = Number(settings.waterLevelMin ?? 50.0);
  const maxLevel = Number(settings.waterLevelMax ?? 85.0);

  const issues = [];
  if (latest.temperature > tempMax) issues.push(`Suhu tinggi (${latest.temperature} °C)`);
  if (latest.temperature < tempMin) issues.push(`Suhu rendah (${latest.temperature} °C)`);
  if (latest.ph < phMin) issues.push(`pH rendah (${latest.ph})`);
  if (latest.ph > phMax) issues.push(`pH tinggi (${latest.ph})`);
  if (latest.waterLevel < minLevel) issues.push(`Ketinggian air rendah (${latest.waterLevel} cm)`);
  if (latest.waterLevel > maxLevel) issues.push(`Ketinggian air tinggi (${latest.waterLevel} cm)`);

  if (issues.length === 0) {
    return {
      status: 'Normal',
      message: 'Sistem bekerja dengan normal. Kualitas dan ketinggian air dalam batas aman.',
      issues: [],
    };
  }
  if (issues.length === 1) {
    return {
      status: 'Peringatan',
      message: `Perhatian: ${issues[0]}. Periksa kondisi kolam dan lakukan tindakan manual jika diperlukan.`,
      issues,
    };
  }
  return {
    status: 'Kritis',
    message: `Kondisi kolam melewati batas aman: ${issues.join(', ')}. Segera periksa sistem bioflok!`,
    issues,
  };
}
