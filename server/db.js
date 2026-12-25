const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');

const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'bioflok.db');
const db = new DatabaseSync(dbPath);

// Initialize schema
db.exec(`
  CREATE TABLE IF NOT EXISTS sensor_readings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    recorded_at TEXT NOT NULL,
    temperature REAL NOT NULL,
    ph REAL NOT NULL,
    turbidity REAL NOT NULL,
    room_temp REAL NOT NULL DEFAULT 30.1,
    air_humidity REAL NOT NULL DEFAULT 72.0,
    water_level REAL NOT NULL DEFAULT 70.0,
    source TEXT NOT NULL DEFAULT 'simulation'
  );

  CREATE INDEX IF NOT EXISTS idx_sensor_recorded_at ON sensor_readings(recorded_at);

  CREATE TABLE IF NOT EXISTS settings (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    email_notifications INTEGER NOT NULL DEFAULT 1,
    email_address TEXT NOT NULL DEFAULT 'masfron02@gmail.com',
    whatsapp_notifications INTEGER NOT NULL DEFAULT 1,
    whatsapp_number TEXT NOT NULL DEFAULT '085974836846',
    whatsapp_provider TEXT NOT NULL DEFAULT 'fonnte',
    whatsapp_api_key TEXT NOT NULL DEFAULT '',
    whatsapp_webhook_url TEXT NOT NULL DEFAULT '',
    temp_min REAL NOT NULL DEFAULT 24.0,
    temp_max REAL NOT NULL DEFAULT 32.0,
    ph_min REAL NOT NULL DEFAULT 6.5,
    ph_max REAL NOT NULL DEFAULT 8.0,
    turbidity_max REAL NOT NULL DEFAULT 60.0,
    water_level_min REAL NOT NULL DEFAULT 50.0,
    water_level_max REAL NOT NULL DEFAULT 85.0,
    device_name TEXT NOT NULL DEFAULT 'Smart Bioflok ESP32',
    firmware_version TEXT NOT NULL DEFAULT 'v1.0.0',
    ip_address TEXT NOT NULL DEFAULT '192.168.1.100',
    last_device_update TEXT NOT NULL DEFAULT '',
    simulation_mode INTEGER NOT NULL DEFAULT 1,
    firebase_database_url TEXT NOT NULL DEFAULT 'https://smartbioflok-default-rtdb.asia-southeast1.firebasedatabase.app',
    firebase_auth_secret TEXT NOT NULL DEFAULT ''
  );

  CREATE TABLE IF NOT EXISTS pump_state (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    drain_pump INTEGER NOT NULL DEFAULT 0,
    drain_started_at TEXT,
    fill_pump INTEGER NOT NULL DEFAULT 0,
    fill_started_at TEXT,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS alert_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    created_at TEXT NOT NULL,
    parameter TEXT NOT NULL,
    value TEXT NOT NULL,
    condition_text TEXT NOT NULL,
    channel TEXT NOT NULL DEFAULT 'whatsapp',
    status TEXT NOT NULL DEFAULT 'logged',
    message TEXT NOT NULL,
    response_detail TEXT DEFAULT ''
  );
`);

// Safe migration for existing SQLite databases
const readingColumns = db.prepare('PRAGMA table_info(sensor_readings)').all().map((c) => c.name);
if (!readingColumns.includes('air_humidity')) {
  db.exec('ALTER TABLE sensor_readings ADD COLUMN air_humidity REAL NOT NULL DEFAULT 72.0');
}

const settingsColumns = db.prepare('PRAGMA table_info(settings)').all().map((c) => c.name);
if (!settingsColumns.includes('firebase_database_url')) {
  db.exec("ALTER TABLE settings ADD COLUMN firebase_database_url TEXT NOT NULL DEFAULT ''");
}
if (!settingsColumns.includes('firebase_auth_secret')) {
  db.exec("ALTER TABLE settings ADD COLUMN firebase_auth_secret TEXT NOT NULL DEFAULT ''");
}
if (!settingsColumns.includes('water_level_min')) {
  db.exec('ALTER TABLE settings ADD COLUMN water_level_min REAL NOT NULL DEFAULT 50.0');
}
if (!settingsColumns.includes('water_level_max')) {
  db.exec('ALTER TABLE settings ADD COLUMN water_level_max REAL NOT NULL DEFAULT 85.0');
}

// Seed default settings if empty
const existingSettings = db.prepare('SELECT id FROM settings WHERE id = 1').get();
if (!existingSettings) {
  db.prepare(`
    INSERT INTO settings (id, last_device_update)
    VALUES (1, ?)
  `).run(new Date().toISOString());
}

// Seed default pump state if empty (both OFF by default, manual only)
const existingPump = db.prepare('SELECT id FROM pump_state WHERE id = 1').get();
if (!existingPump) {
  db.prepare(`
    INSERT INTO pump_state (id, drain_pump, drain_started_at, fill_pump, fill_started_at, updated_at)
    VALUES (1, 0, NULL, 0, NULL, ?)
  `).run(new Date().toISOString());
}

// Seed realistic 24h development simulation readings if table is empty
const readingCount = db.prepare('SELECT COUNT(*) as count FROM sensor_readings').get().count;
if (readingCount === 0) {
  const now = Date.now();
  const insertStmt = db.prepare(`
    INSERT INTO sensor_readings (recorded_at, temperature, ph, turbidity, room_temp, air_humidity, water_level, source)
    VALUES (?, ?, ?, ?, ?, ?, ?, 'simulation')
  `);

  let temp = 28.1;
  let ph = 7.1;
  let turbidity = 43.0;
  let roomTemp = 29.8;
  let airHumidity = 72.0;

  // Generate 24 hours of 5-minute interval data (288 points) with smooth realistic curves
  for (let i = 288; i >= 0; i--) {
    const ts = new Date(now - i * 5 * 60 * 1000);
    const wave = Math.sin(i / 18) * 0.45;
    temp = Number(Math.max(26.5, Math.min(30.2, 28.4 + wave + Math.cos(i / 7) * 0.18)).toFixed(1));
    ph = Number(Math.max(6.8, Math.min(7.5, 7.15 + Math.sin(i / 22) * 0.14 + Math.cos(i / 9) * 0.05)).toFixed(1));
    turbidity = Number(Math.max(36, Math.min(52, 43.5 + Math.sin(i / 14) * 3.5 + Math.cos(i / 5) * 1.2)).toFixed(0));
    roomTemp = Number(Math.max(28.0, Math.min(32.0, 30.1 + Math.sin(i / 24) * 0.8)).toFixed(1));
    airHumidity = Number(Math.max(64.0, Math.min(82.0, 72.5 + Math.cos(i / 20) * 3.5)).toFixed(1));

    // Match the clean reference baseline at the very latest point
    if (i === 0) {
      temp = 28.5;
      ph = 7.2;
      turbidity = 45;
      roomTemp = 30.1;
      airHumidity = 72.0;
    } else if (i === 1) {
      temp = 28.3;
      ph = 7.1;
      turbidity = 46;
      roomTemp = 30.0;
      airHumidity = 71.5;
    }

    insertStmt.run(ts.toISOString(), temp, ph, turbidity, roomTemp, airHumidity, 70.0);
  }
}

module.exports = db;
