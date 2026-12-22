/**
 * Firebase Realtime Database Sync Module (REST API)
 * Mendukung sinkronisasi dua arah antara:
 *  - ESP32 <-> Firebase Realtime Database <-> Backend Smart Bioflok <-> Web Dashboard
 *
 * Struktur Node Firebase Realtime Database:
 *  /bioflok/latest    -> Data pembacaan sensor terbaru (suhu, pH, turbidity, roomTemp, waterLevel, source, recordedAt)
 *  /bioflok/history   -> Riwayat data sensor (push key otomatis)
 *  /bioflok/pumps     -> Status kontrol pompa MANUAL + interlock (drainPump, fillPump, drainStartedAt, fillStartedAt)
 *  /bioflok/settings  -> Pengaturan notifikasi (email, WhatsApp), batas alert, dan info perangkat ESP32
 *  /bioflok/alerts    -> Log notifikasi peringatan WhatsApp/Email
 */

function normalizeBaseUrl(url) {
  if (!url) return '';
  return String(url).trim().replace(/\/+$/, '');
}

function buildUrl(baseUrl, nodePath, authSecret) {
  const cleanBase = normalizeBaseUrl(baseUrl);
  if (!cleanBase) return null;
  const cleanPath = nodePath.replace(/^\/+/, '');
  const authQuery = authSecret && authSecret.trim() ? `?auth=${encodeURIComponent(authSecret.trim())}` : '';
  return `${cleanBase}/${cleanPath}.json${authQuery}`;
}

async function fbGet(config, nodePath) {
  const url = buildUrl(config.databaseUrl, nodePath, config.authSecret);
  if (!url) return null;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Firebase GET ${nodePath} HTTP ${res.status}`);
  }
  return res.json();
}

async function fbPut(config, nodePath, data) {
  const url = buildUrl(config.databaseUrl, nodePath, config.authSecret);
  if (!url) return null;
  const res = await fetch(url, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    throw new Error(`Firebase PUT ${nodePath} HTTP ${res.status}`);
  }
  return res.json();
}

async function fbPost(config, nodePath, data) {
  const url = buildUrl(config.databaseUrl, nodePath, config.authSecret);
  if (!url) return null;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    throw new Error(`Firebase POST ${nodePath} HTTP ${res.status}`);
  }
  return res.json();
}

async function testFirebaseConnection(config) {
  const cleanBase = normalizeBaseUrl(config.databaseUrl);
  if (!cleanBase) {
    return { ok: false, message: 'Firebase Database URL belum diisi.' };
  }
  try {
    const pingPayload = {
      status: 'connected',
      app: 'Smart Bioflok IoT',
      checkedAt: new Date().toISOString(),
    };
    await fbPut(config, 'bioflok/_health', pingPayload);
    return {
      ok: true,
      message: `Berhasil terhubung ke Firebase Realtime Database (${cleanBase}).`,
    };
  } catch (err) {
    return {
      ok: false,
      message: `Gagal terhubung ke Firebase: ${err.message}`,
    };
  }
}

module.exports = {
  normalizeBaseUrl,
  fbGet,
  fbPut,
  fbPost,
  testFirebaseConnection,
};
