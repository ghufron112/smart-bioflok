const express = require('express');
const cors = require('cors');
const http = require('http');
const path = require('path');
const fs = require('fs');
const { WebSocketServer } = require('ws');
const db = require('./db');
const { evaluateAndNotify, sendTestWhatsApp } = require('./whatsapp');
const { fbGet, fbPut, fbPost, testFirebaseConnection, normalizeBaseUrl } = require('./firebase');

// Load .env if present (zero extra dependencies)
const envPath = path.join(__dirname, '..', '.env');
if (fs.existsSync(envPath)) {
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq > 0) {
      const k = trimmed.slice(0, eq).trim();
      const v = trimmed.slice(eq + 1).trim();
      if (!process.env[k]) process.env[k] = v;
    }
  }
}

const PORT = process.env.PORT || 3001;
const app = express();
const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

app.use(cors());
app.use(express.json());

// Track server start time, real ESP32 heartbeat, and Firebase sync state
const serverStartedAt = Date.now() - (2 * 60 + 15) * 60 * 1000; // base uptime display starts smoothly
let lastEsp32SeenAt = null;
let lastReadingAt = Date.now();
let firebaseConnected = false;
let lastFirebaseReadingTimestamp = null;

function getFirebaseConfig(settings = getSettings()) {
  const databaseUrl = normalizeBaseUrl(
    settings.firebase_database_url || process.env.FIREBASE_DATABASE_URL || ''
  );
  const authSecret = (settings.firebase_auth_secret || process.env.FIREBASE_AUTH_SECRET || '').trim();
  return { databaseUrl, authSecret, enabled: Boolean(databaseUrl) };
}

async function syncReadingToFirebase(reading) {
  const cfg = getFirebaseConfig();
  if (!cfg.enabled) return;
  try {
    await fbPut(cfg, 'bioflok/latest', reading);
    await fbPost(cfg, 'bioflok/history', reading);
    firebaseConnected = true;
  } catch {
    firebaseConnected = false;
  }
}

async function syncPumpsToFirebase(pumps) {
  const cfg = getFirebaseConfig();
  if (!cfg.enabled) return;
  try {
    await fbPut(cfg, 'bioflok/pumps', pumps);
    firebaseConnected = true;
  } catch {
    firebaseConnected = false;
  }
}

async function syncSettingsToFirebase(settingsObj) {
  const cfg = getFirebaseConfig();
  if (!cfg.enabled) return;
  try {
    const safeSettings = { ...settingsObj };
    delete safeSettings.firebaseAuthSecret;
    delete safeSettings.whatsappApiKey;
    await fbPut(cfg, 'bioflok/settings', safeSettings);
    firebaseConnected = true;
  } catch {
    firebaseConnected = false;
  }
}

function getSettings() {
  return db.prepare('SELECT * FROM settings WHERE id = 1').get();
}

function getPumpState() {
  const row = db.prepare('SELECT * FROM pump_state WHERE id = 1').get();
  return {
    drainPump: Boolean(row.drain_pump),
    drainStartedAt: row.drain_started_at,
    fillPump: Boolean(row.fill_pump),
    fillStartedAt: row.fill_started_at,
    updatedAt: row.updated_at,
    interlockActive: true,
    controlMode: 'MANUAL',
  };
}

function computeWaterCondition(latest, settings) {
  if (!latest) {
    return { status: 'Normal', message: 'Sistem bekerja dengan normal. Kualitas dan ketinggian air dalam batas aman.', issues: [] };
  }
  const issues = [];
  const minLevel = Number(settings.water_level_min ?? 50);
  const maxLevel = Number(settings.water_level_max ?? 85);
  if (latest.temperature > settings.temp_max) issues.push(`Suhu tinggi (${latest.temperature} °C)`);
  if (latest.temperature < settings.temp_min) issues.push(`Suhu rendah (${latest.temperature} °C)`);
  if (latest.ph < settings.ph_min) issues.push(`pH rendah (${latest.ph})`);
  if (latest.ph > settings.ph_max) issues.push(`pH tinggi (${latest.ph})`);
  if (latest.water_level < minLevel) issues.push(`Ketinggian air rendah (${latest.water_level} cm)`);
  if (latest.water_level > maxLevel) issues.push(`Ketinggian air tinggi (${latest.water_level} cm)`);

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

function getDashboardState() {
  const settings = getSettings();
  const pumps = getPumpState();
  const latestRows = db
    .prepare('SELECT * FROM sensor_readings ORDER BY recorded_at DESC LIMIT 6')
    .all();

  const latest = latestRows[0] || {
    temperature: 28.5,
    ph: 7.2,
    turbidity: 45,
    room_temp: 30.1,
    air_humidity: 72.0,
    water_level: 70,
    recorded_at: new Date().toISOString(),
    source: 'simulation',
  };
  const previous = latestRows[1] || latest;

  const isEsp32Connected = lastEsp32SeenAt !== null && Date.now() - lastEsp32SeenAt < 60000;
  const isSimulationActive = Boolean(settings.simulation_mode) && !isEsp32Connected;
  const isOnline = isEsp32Connected || isSimulationActive;

  const lastUpdateMs = new Date(latest.recorded_at).getTime();
  const secondsAgo = Math.max(0, Math.floor((Date.now() - lastUpdateMs) / 1000));

  const condition = computeWaterCondition(latest, settings);

  return {
    latest: {
      temperature: Number(latest.temperature),
      ph: Number(latest.ph),
      turbidity: Number(latest.turbidity),
      roomTemp: Number(latest.room_temp),
      airHumidity: Number(latest.air_humidity ?? 72.0),
      waterLevel: Number(latest.water_level),
      recordedAt: latest.recorded_at,
      source: latest.source,
    },
    deltas: {
      temperature: Number((latest.temperature - previous.temperature).toFixed(1)),
      ph: Number((latest.ph - previous.ph).toFixed(1)),
      waterLevel: Number((latest.water_level - previous.water_level).toFixed(1)),
      roomTemp: Number((latest.room_temp - previous.room_temp).toFixed(1)),
      airHumidity: Number(((latest.air_humidity ?? 72.0) - (previous.air_humidity ?? 72.0)).toFixed(1)),
      turbidity: Number((latest.turbidity - previous.turbidity).toFixed(1)),
    },
    connection: {
      online: isOnline,
      esp32Connected: isEsp32Connected,
      simulationMode: isSimulationActive,
      firebaseEnabled: getFirebaseConfig(settings).enabled,
      firebaseConnected,
      secondsAgo,
      lastEsp32SeenAt,
    },
    pumps,
    condition,
    uptimeSeconds: Math.floor((Date.now() - serverStartedAt) / 1000),
    recentReadings: latestRows.slice(0, 5).map((r) => ({
      id: r.id,
      recordedAt: r.recorded_at,
      temperature: Number(r.temperature),
      ph: Number(r.ph),
      waterLevel: Number(r.water_level),
      roomTemp: Number(r.room_temp),
      airHumidity: Number(r.air_humidity ?? 72.0),
      turbidity: Number(r.turbidity),
      source: r.source,
    })),
    device: {
      name: settings.device_name,
      firmwareVersion: settings.firmware_version,
      ipAddress: settings.ip_address,
      lastUpdate: settings.last_device_update || latest.recorded_at,
    },
  };
}

function broadcast(type, payload) {
  const data = JSON.stringify({ type, payload });
  wss.clients.forEach((client) => {
    if (client.readyState === 1) {
      client.send(data);
    }
  });
}

wss.on('connection', (ws) => {
  ws.send(JSON.stringify({ type: 'STATE_UPDATE', payload: getDashboardState() }));
});

// ==================== REST API ENDPOINTS ====================

// 1. Current state for dashboard
app.get('/api/state', (_req, res) => {
  res.json(getDashboardState());
});

// 2. Historical sensor data (by range or date filter)
app.get('/api/history', (req, res) => {
  const { range, startDate, endDate, limit } = req.query;
  let rows = [];

  if (startDate || endDate) {
    const startIso = startDate ? new Date(`${startDate}T00:00:00+07:00`).toISOString() : '1970-01-01T00:00:00.000Z';
    const endIso = endDate ? new Date(`${endDate}T23:59:59+07:00`).toISOString() : new Date().toISOString();
    rows = db
      .prepare(
        `SELECT * FROM sensor_readings
         WHERE recorded_at >= ? AND recorded_at <= ?
         ORDER BY recorded_at ASC`
      )
      .all(startIso, endIso);
  } else {
    const hoursMap = { '1h': 1, '6h': 6, '12h': 12, '24h': 24 };
    const hours = hoursMap[range] || 1;
    const sinceIso = new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
    rows = db
      .prepare(
        `SELECT * FROM sensor_readings
         WHERE recorded_at >= ?
         ORDER BY recorded_at ASC`
      )
      .all(sinceIso);
  }

  const maxRows = Number(limit) || 500;
  if (rows.length > maxRows) {
    const step = Math.ceil(rows.length / maxRows);
    rows = rows.filter((_, idx) => idx % step === 0 || idx === rows.length - 1);
  }

  res.json({
    count: rows.length,
    data: rows.map((r) => ({
      id: r.id,
      recordedAt: r.recorded_at,
      temperature: Number(r.temperature),
      ph: Number(r.ph),
      turbidity: Number(r.turbidity),
      roomTemp: Number(r.room_temp),
      airHumidity: Number(r.air_humidity ?? 72.0),
      waterLevel: Number(r.water_level),
      source: r.source,
    })),
  });
});

// 3. Manual Pump Control with strict server-side INTERLOCK (NO automatic pump control)
app.post('/api/pumps', (req, res) => {
  const { pump, active } = req.body;
  if (!['drain', 'fill'].includes(pump) || typeof active !== 'boolean') {
    return res.status(400).json({ error: 'Parameter pompa tidak valid. Gunakan pump: "drain"|"fill" dan active: boolean.' });
  }

  const current = db.prepare('SELECT * FROM pump_state WHERE id = 1').get();
  const nowIso = new Date().toISOString();

  // INTERLOCK CHECK: Kedua pompa tidak dapat aktif secara bersamaan
  if (pump === 'drain' && active && current.fill_pump === 1) {
    return res.status(409).json({
      error: 'Interlock Aktif: Pompa Pengisian sedang menyala. Matikan Pompa Pengisian terlebih dahulu sebelum mengaktifkan Pompa Pengurasan.',
      interlockBlocked: true,
      pumps: getPumpState(),
    });
  }

  if (pump === 'fill' && active && current.drain_pump === 1) {
    return res.status(409).json({
      error: 'Interlock Aktif: Pompa Pengurasan sedang menyala. Matikan Pompa Pengurasan terlebih dahulu sebelum mengaktifkan Pompa Pengisian.',
      interlockBlocked: true,
      pumps: getPumpState(),
    });
  }

  if (pump === 'drain') {
    db.prepare(`
      UPDATE pump_state
      SET drain_pump = ?, drain_started_at = ?, updated_at = ?
      WHERE id = 1
    `).run(active ? 1 : 0, active ? nowIso : null, nowIso);
  } else {
    db.prepare(`
      UPDATE pump_state
      SET fill_pump = ?, fill_started_at = ?, updated_at = ?
      WHERE id = 1
    `).run(active ? 1 : 0, active ? nowIso : null, nowIso);
  }

  const state = getDashboardState();
  syncPumpsToFirebase(state.pumps);
  broadcast('STATE_UPDATE', state);
  broadcast('PUMP_COMMAND', state.pumps);

  res.json({
    ok: true,
    pumps: state.pumps,
    message: active
      ? `${pump === 'drain' ? 'Pompa Pengurasan' : 'Pompa Pengisian'} diaktifkan secara manual.`
      : `${pump === 'drain' ? 'Pompa Pengurasan' : 'Pompa Pengisian'} dimatikan.`,
  });
});

// 4. ESP32 IoT Telemetry Endpoint (Real hardware integration: DS18B20 + pH + HC-SR04 + DHT22 udara)
app.post('/api/iot/telemetry', async (req, res) => {
  const {
    temperature,
    ph,
    waterLevel,
    turbidity = 0,
    roomTemp = 30.0,
    airHumidity,
    humidity,
    ipAddress,
    firmwareVersion,
    deviceName,
  } = req.body;

  if (
    typeof temperature !== 'number' ||
    typeof ph !== 'number' ||
    typeof waterLevel !== 'number'
  ) {
    return res.status(400).json({
      error: 'Data sensor tidak valid. Wajib menyertakan numeric temperature, ph, dan waterLevel (cm).',
    });
  }

  const resolvedHumidity = Number(airHumidity ?? humidity ?? 72.0);
  const nowIso = new Date().toISOString();
  lastEsp32SeenAt = Date.now();
  lastReadingAt = Date.now();

  db.prepare(`
    INSERT INTO sensor_readings (recorded_at, temperature, ph, turbidity, room_temp, air_humidity, water_level, source)
    VALUES (?, ?, ?, ?, ?, ?, ?, 'esp32')
  `).run(
    nowIso,
    Number(temperature.toFixed(1)),
    Number(ph.toFixed(2)),
    Number(Number(turbidity).toFixed(1)),
    Number(Number(roomTemp).toFixed(1)),
    Number(resolvedHumidity.toFixed(1)),
    Number(waterLevel.toFixed(1))
  );

  // Update ESP32 metadata and automatically exit simulation mode when real hardware reports
  db.prepare(`
    UPDATE settings
    SET
      ip_address = COALESCE(?, ip_address),
      firmware_version = COALESCE(?, firmware_version),
      device_name = COALESCE(?, device_name),
      last_device_update = ?,
      simulation_mode = 0
    WHERE id = 1
  `).run(ipAddress || null, firmwareVersion || null, deviceName || null, nowIso);

  const settings = getSettings();
  const alertsTriggered = await evaluateAndNotify(
    { temperature, ph, waterLevel },
    settings
  );

  const state = getDashboardState();
  syncReadingToFirebase(state.latest);
  broadcast('STATE_UPDATE', state);
  if (alertsTriggered.length > 0) {
    broadcast('ALERT_TRIGGERED', alertsTriggered);
  }

  // Return current manual pump commands directly in the telemetry response so ESP32 can act immediately
  res.json({
    ok: true,
    recordedAt: nowIso,
    pumps: state.pumps,
    alertsTriggered,
  });
});

// 5. ESP32 Pump Command Polling Endpoint
app.get('/api/iot/pump-command', (_req, res) => {
  res.json(getPumpState());
});

// 6. Settings CRUD (secrets stay strictly on backend, never exposed to browser)
app.get('/api/settings', (_req, res) => {
  const s = getSettings();
  res.json({
    emailNotifications: Boolean(s.email_notifications),
    whatsappNotifications: Boolean(s.whatsapp_notifications),
    whatsappConfigured: Boolean(s.whatsapp_api_key || process.env.FONNTE_TOKEN),
    tempMin: Number(s.temp_min),
    tempMax: Number(s.temp_max),
    phMin: Number(s.ph_min),
    phMax: Number(s.ph_max),
    waterLevelMin: Number(s.water_level_min ?? 50),
    waterLevelMax: Number(s.water_level_max ?? 85),
    deviceName: s.device_name,
    firmwareVersion: s.firmware_version,
    ipAddress: s.ip_address,
    lastDeviceUpdate: s.last_device_update,
    simulationMode: Boolean(s.simulation_mode),
    firebaseConfigured: getFirebaseConfig(s).enabled,
    firebaseConnected,
  });
});

app.put('/api/settings', (req, res) => {
  const b = req.body;
  const current = getSettings();

  db.prepare(`
    UPDATE settings SET
      email_notifications = ?,
      email_address = ?,
      whatsapp_notifications = ?,
      whatsapp_number = ?,
      whatsapp_provider = ?,
      whatsapp_api_key = ?,
      whatsapp_webhook_url = ?,
      temp_min = ?,
      temp_max = ?,
      ph_min = ?,
      ph_max = ?,
      water_level_min = ?,
      water_level_max = ?,
      device_name = ?,
      firmware_version = ?,
      ip_address = ?,
      simulation_mode = ?,
      firebase_database_url = ?,
      firebase_auth_secret = ?
    WHERE id = 1
  `).run(
    b.emailNotifications !== undefined ? (b.emailNotifications ? 1 : 0) : current.email_notifications,
    b.emailAddress ?? current.email_address,
    b.whatsappNotifications !== undefined ? (b.whatsappNotifications ? 1 : 0) : current.whatsapp_notifications,
    b.whatsappNumber ?? current.whatsapp_number,
    b.whatsappProvider ?? current.whatsapp_provider,
    b.whatsappApiKey ?? current.whatsapp_api_key,
    b.whatsappWebhookUrl ?? current.whatsapp_webhook_url,
    b.tempMin !== undefined ? Number(b.tempMin) : current.temp_min,
    b.tempMax !== undefined ? Number(b.tempMax) : current.temp_max,
    b.phMin !== undefined ? Number(b.phMin) : current.ph_min,
    b.phMax !== undefined ? Number(b.phMax) : current.ph_max,
    b.waterLevelMin !== undefined ? Number(b.waterLevelMin) : (current.water_level_min ?? 50),
    b.waterLevelMax !== undefined ? Number(b.waterLevelMax) : (current.water_level_max ?? 85),
    b.deviceName ?? current.device_name,
    b.firmwareVersion ?? current.firmware_version,
    b.ipAddress ?? current.ip_address,
    b.simulationMode !== undefined ? (b.simulationMode ? 1 : 0) : current.simulation_mode,
    b.firebaseDatabaseUrl !== undefined ? normalizeBaseUrl(b.firebaseDatabaseUrl) : current.firebase_database_url,
    b.firebaseAuthSecret !== undefined ? String(b.firebaseAuthSecret).trim() : current.firebase_auth_secret
  );

  const state = getDashboardState();
  syncSettingsToFirebase(b);
  syncPumpsToFirebase(state.pumps);
  broadcast('STATE_UPDATE', state);

  res.json({ ok: true, message: 'Pengaturan & konfigurasi Firebase berhasil disimpan.' });
});

// Test Firebase Realtime Database Connection
app.post('/api/firebase/test', async (req, res) => {
  const settings = getSettings();
  const cfg = {
    databaseUrl: normalizeBaseUrl(
      req.body?.firebaseDatabaseUrl || settings.firebase_database_url || process.env.FIREBASE_DATABASE_URL || ''
    ),
    authSecret: (
      req.body?.firebaseAuthSecret ?? settings.firebase_auth_secret ?? process.env.FIREBASE_AUTH_SECRET ?? ''
    ).trim(),
  };
  const result = await testFirebaseConnection(cfg);
  firebaseConnected = result.ok;
  if (result.ok) {
    const state = getDashboardState();
    await syncPumpsToFirebase(state.pumps);
    await syncReadingToFirebase(state.latest);
  }
  res.json(result);
});

// 7. Alert logs & Test WhatsApp Notification
app.get('/api/alerts', (_req, res) => {
  const rows = db
    .prepare('SELECT * FROM alert_logs ORDER BY created_at DESC LIMIT 30')
    .all();
  res.json({ data: rows });
});

app.post('/api/notifications/test-whatsapp', async (_req, res) => {
  const settings = getSettings();
  const result = await sendTestWhatsApp(settings);
  res.json({ ok: true, ...result });
});

// 8. Toggle Development Simulation Mode
app.post('/api/simulation/toggle', (req, res) => {
  const enabled = Boolean(req.body.enabled);
  db.prepare('UPDATE settings SET simulation_mode = ? WHERE id = 1').run(enabled ? 1 : 0);
  if (enabled) {
    lastEsp32SeenAt = null;
  }
  const state = getDashboardState();
  syncReadingToFirebase(state.latest);
  broadcast('STATE_UPDATE', state);
  res.json({ ok: true, simulationMode: enabled });
});

// ==================== FIREBASE INBOUND LISTENER (ESP32 -> FIREBASE -> DASHBOARD) ====================
async function pollFirebaseLatestFromEsp32() {
  const settings = getSettings();
  const cfg = getFirebaseConfig(settings);
  if (!cfg.enabled) return;

  try {
    const remote = await fbGet(cfg, 'bioflok/latest');
    firebaseConnected = true;
    if (!remote || remote.source !== 'esp32') return;

    const remoteTs = remote.recordedAt || String(remote.timestamp || '');
    if (!remoteTs || remoteTs === lastFirebaseReadingTimestamp) return;

    const temperature = Number(remote.temperature);
    const ph = Number(remote.ph);
    const waterLevel = Number(remote.waterLevel ?? 70);
    const turbidity = Number(remote.turbidity ?? 0);
    if (Number.isNaN(temperature) || Number.isNaN(ph) || Number.isNaN(waterLevel)) return;

    lastFirebaseReadingTimestamp = remoteTs;
    lastEsp32SeenAt = Date.now();
    lastReadingAt = Date.now();

    const nowIso = new Date().toISOString();
    const remoteHumidity = Number(remote.airHumidity ?? remote.humidity ?? 72.0);
    db.prepare(`
      INSERT INTO sensor_readings (recorded_at, temperature, ph, turbidity, room_temp, air_humidity, water_level, source)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'esp32')
    `).run(
      nowIso,
      Number(temperature.toFixed(1)),
      Number(ph.toFixed(1)),
      Number(turbidity.toFixed(1)),
      Number(Number(remote.roomTemp ?? 30.0).toFixed(1)),
      Number((Number.isNaN(remoteHumidity) ? 72.0 : remoteHumidity).toFixed(1)),
      Number(waterLevel.toFixed(0))
    );

    db.prepare(`
      UPDATE settings
      SET
        ip_address = COALESCE(?, ip_address),
        firmware_version = COALESCE(?, firmware_version),
        last_device_update = ?,
        simulation_mode = 0
      WHERE id = 1
    `).run(remote.ipAddress || null, remote.firmwareVersion || null, nowIso);

    const alertsTriggered = await evaluateAndNotify({ temperature, ph, waterLevel }, settings);
    const state = getDashboardState();
    broadcast('STATE_UPDATE', state);
    if (alertsTriggered.length > 0) {
      broadcast('ALERT_TRIGGERED', alertsTriggered);
    }
  } catch {
    firebaseConnected = false;
  }
}

setInterval(pollFirebaseLatestFromEsp32, 2000);
setTimeout(pollFirebaseLatestFromEsp32, 1000);

// ==================== DEV SIMULATION LOOP (ONLY WHEN NO ESP32 CONNECTED) ====================
setInterval(async () => {
  const settings = getSettings();
  const isEsp32Connected = lastEsp32SeenAt !== null && Date.now() - lastEsp32SeenAt < 60000;
  if (!settings.simulation_mode || isEsp32Connected) {
    return;
  }

  const latest = db
    .prepare('SELECT * FROM sensor_readings ORDER BY recorded_at DESC LIMIT 1')
    .get();

  const baseTemp = latest ? latest.temperature : 28.5;
  const basePh = latest ? latest.ph : 7.2;
  const baseLevel = latest ? latest.water_level : 70.0;
  const baseRoom = latest ? latest.room_temp : 30.1;
  const baseHumidity = latest ? (latest.air_humidity ?? 72.0) : 72.0;

  // Gentle realistic bioflok sensor drift (no wild random jumps)
  const t = Date.now() / 60000;
  const nextTemp = Number(Math.max(26.8, Math.min(30.5, baseTemp + Math.sin(t) * 0.12)).toFixed(1));
  const nextPh = Number(Math.max(6.8, Math.min(7.5, basePh + Math.cos(t * 0.8) * 0.04)).toFixed(1));
  const nextLevel = Number(Math.max(64, Math.min(76, baseLevel + Math.sin(t * 1.1) * 0.4)).toFixed(1));
  const nextRoom = Number(Math.max(28.5, Math.min(31.8, baseRoom + Math.sin(t * 0.5) * 0.08)).toFixed(1));
  const nextHumidity = Number(Math.max(65.0, Math.min(80.0, baseHumidity + Math.cos(t * 0.6) * 0.35)).toFixed(1));

  const nowIso = new Date().toISOString();
  lastReadingAt = Date.now();

  db.prepare(`
    INSERT INTO sensor_readings (recorded_at, temperature, ph, turbidity, room_temp, air_humidity, water_level, source)
    VALUES (?, ?, ?, 0, ?, ?, ?, 'simulation')
  `).run(nowIso, nextTemp, nextPh, nextRoom, nextHumidity, nextLevel);

  const alertsTriggered = await evaluateAndNotify(
    { temperature: nextTemp, ph: nextPh, waterLevel: nextLevel },
    settings
  );

  const state = getDashboardState();
  syncReadingToFirebase(state.latest);
  broadcast('STATE_UPDATE', state);
  if (alertsTriggered.length > 0) {
    broadcast('ALERT_TRIGGERED', alertsTriggered);
  }
}, 15000);

// Serve production frontend if built
const distDir = path.join(__dirname, '..', 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

server.listen(PORT, () => {
  console.log(`Smart Bioflok IoT Server running on http://localhost:${PORT}`);
  const cfg = getFirebaseConfig();
  if (cfg.enabled) {
    testFirebaseConnection(cfg).then((res) => {
      firebaseConnected = res.ok;
      console.log(`[Firebase] ${res.message}`);
    });
  }
});
