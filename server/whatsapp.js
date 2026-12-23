const db = require('./db');

// Cooldown tracker so WhatsApp does not spam every few seconds for the same parameter
const lastAlertSentAt = {};
const ALERT_COOLDOWN_MS = 5 * 60 * 1000; // 5 minutes per parameter

function formatWaktuWIB(date = new Date()) {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      timeZone: 'Asia/Jakarta',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }).format(date) + ' WIB';
  } catch {
    return date.toISOString();
  }
}

function buildWhatsAppMessage({ parameter, value, conditionText, timestamp }) {
  return [
    `🐟 *BIOBOT – PERINGATAN SMART BIOFLOK IoT*`,
    ``,
    `• *Parameter Sensor* : ${parameter}`,
    `• *Nilai Pembacaan*  : ${value}`,
    `• *Kondisi Terdeteksi*: ${conditionText}`,
    `• *Waktu Kejadian*   : ${timestamp}`,
    ``,
    `_Pesan ini hanya sebagai informasi monitoring. Pengendalian pompa dilakukan secara MANUAL melalui dashboard Smart Bioflok IoT._`,
  ].join('\n');
}

async function dispatchWhatsApp(settings, message) {
  let number = (settings.whatsapp_number || '').replace(/[^0-9]/g, '');
  if (number.startsWith('0')) {
    number = '62' + number.slice(1);
  }
  const provider = settings.whatsapp_provider || 'fonnte';
  const apiKey = (settings.whatsapp_api_key || '').trim();
  const webhookUrl = (settings.whatsapp_webhook_url || '').trim();

  if (!number && provider !== 'webhook') {
    return { status: 'skipped', detail: 'Nomor WhatsApp belum diisi.' };
  }

  try {
    if (provider === 'fonnte') {
      if (!apiKey) {
        return {
          status: 'simulated_sent',
          detail: 'API Key Fonnte belum diisi — notifikasi dicatat dalam log sistem (mode lokal).',
        };
      }
      const res = await fetch('https://api.fonnte.com/send', {
        method: 'POST',
        headers: {
          Authorization: apiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          target: number,
          message,
        }),
      });
      const text = await res.text();
      return {
        status: res.ok ? 'sent' : 'failed',
        detail: `Fonnte HTTP ${res.status}: ${text.slice(0, 200)}`,
      };
    }

    if (provider === 'callmebot') {
      if (!apiKey) {
        return {
          status: 'simulated_sent',
          detail: 'API Key CallMeBot belum diisi — notifikasi dicatat dalam log sistem (mode lokal).',
        };
      }
      const url = `https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(
        number
      )}&text=${encodeURIComponent(message)}&apikey=${encodeURIComponent(apiKey)}`;
      const res = await fetch(url);
      const text = await res.text();
      return {
        status: res.ok ? 'sent' : 'failed',
        detail: `CallMeBot HTTP ${res.status}: ${text.slice(0, 200)}`,
      };
    }

    if (provider === 'webhook') {
      if (!webhookUrl) {
        return {
          status: 'simulated_sent',
          detail: 'URL Webhook WhatsApp belum diisi — notifikasi dicatat dalam log sistem (mode lokal).',
        };
      }
      const res = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          target: number,
          message,
          timestamp: new Date().toISOString(),
        }),
      });
      const text = await res.text();
      return {
        status: res.ok ? 'sent' : 'failed',
        detail: `Webhook HTTP ${res.status}: ${text.slice(0, 200)}`,
      };
    }

    return { status: 'simulated_sent', detail: 'Provider tidak dikenal, dicatat di log.' };
  } catch (err) {
    return { status: 'failed', detail: `Error koneksi WhatsApp API: ${err.message}` };
  }
}

async function evaluateAndNotify(reading, settings, { force = false } = {}) {
  const alerts = [];
  const now = new Date();
  const timestamp = formatWaktuWIB(now);

  if (reading.temperature > settings.temp_max) {
    alerts.push({
      key: 'temp_high',
      parameter: 'Suhu Air',
      value: `${reading.temperature} °C`,
      conditionText: `Suhu melebihi batas maksimum (> ${settings.temp_max} °C)`,
    });
  } else if (reading.temperature < settings.temp_min) {
    alerts.push({
      key: 'temp_low',
      parameter: 'Suhu Air',
      value: `${reading.temperature} °C`,
      conditionText: `Suhu di bawah batas minimum (< ${settings.temp_min} °C)`,
    });
  }

  if (reading.ph < settings.ph_min) {
    alerts.push({
      key: 'ph_low',
      parameter: 'pH Air',
      value: `${reading.ph}`,
      conditionText: `pH terlalu rendah / asam (< ${settings.ph_min})`,
    });
  } else if (reading.ph > settings.ph_max) {
    alerts.push({
      key: 'ph_high',
      parameter: 'pH Air',
      value: `${reading.ph}`,
      conditionText: `pH terlalu tinggi / basa (> ${settings.ph_max})`,
    });
  }

  const minLevel = Number(settings.water_level_min ?? 50);
  const maxLevel = Number(settings.water_level_max ?? 85);

  if (typeof reading.waterLevel === 'number') {
    if (reading.waterLevel < minLevel) {
      alerts.push({
        key: 'water_level_low',
        parameter: 'Ketinggian Air (HC-SR04)',
        value: `${reading.waterLevel} cm`,
        conditionText: `Air kolam terlalu surut / di bawah batas minimum (< ${minLevel} cm)`,
      });
    } else if (reading.waterLevel > maxLevel) {
      alerts.push({
        key: 'water_level_high',
        parameter: 'Ketinggian Air (HC-SR04)',
        value: `${reading.waterLevel} cm`,
        conditionText: `Air kolam terlalu tinggi / berisiko meluap (> ${maxLevel} cm)`,
      });
    }
  }

  const triggered = [];

  for (const alert of alerts) {
    const lastSent = lastAlertSentAt[alert.key] || 0;
    if (!force && Date.now() - lastSent < ALERT_COOLDOWN_MS) {
      continue;
    }

    lastAlertSentAt[alert.key] = Date.now();
    const message = buildWhatsAppMessage({
      parameter: alert.parameter,
      value: alert.value,
      conditionText: alert.conditionText,
      timestamp,
    });

    let result = { status: 'logged', detail: 'Notifikasi WhatsApp nonaktif di pengaturan.' };
    if (settings.whatsapp_notifications) {
      result = await dispatchWhatsApp(settings, message);
    }

    db.prepare(`
      INSERT INTO alert_logs (created_at, parameter, value, condition_text, channel, status, message, response_detail)
      VALUES (?, ?, ?, ?, 'whatsapp', ?, ?, ?)
    `).run(
      now.toISOString(),
      alert.parameter,
      alert.value,
      alert.conditionText,
      result.status,
      message,
      result.detail
    );

    triggered.push({ ...alert, ...result, timestamp });
  }

  return triggered;
}

async function sendTestWhatsApp(settings) {
  const now = new Date();
  const timestamp = formatWaktuWIB(now);
  const message = buildWhatsAppMessage({
    parameter: 'Uji Coba Notifikasi (Suhu Air)',
    value: '32.6 °C',
    conditionText: `Simulasi uji peringatan (> ${settings.temp_max} °C)`,
    timestamp,
  });

  const result = await dispatchWhatsApp(settings, message);

  db.prepare(`
    INSERT INTO alert_logs (created_at, parameter, value, condition_text, channel, status, message, response_detail)
    VALUES (?, ?, ?, ?, 'whatsapp', ?, ?, ?)
  `).run(
    now.toISOString(),
    'Uji Coba WhatsApp',
    '32.6 °C',
    'Tes pengiriman notifikasi WhatsApp dari halaman Pengaturan',
    result.status,
    message,
    result.detail
  );

  return { ...result, message, timestamp };
}

module.exports = {
  evaluateAndNotify,
  sendTestWhatsApp,
  formatWaktuWIB,
};
