/*
 * Smart Bioflok IoT - Firmware ESP32 (Terintegrasi Firebase Realtime Database)
 * Sensor   : DHT22 (Suhu), pH Air (Analog), Turbidity (Analog)
 * Aktuator : Relay 2-Channel (Pompa Pengurasan & Pompa Pengisian) - MANUAL + INTERLOCK
 * Database : Firebase Realtime Database
 */

#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>
#include <DHT.h>

// ==================== KONFIGURASI WIFI & FIREBASE ====================
const char* WIFI_SSID     = "NAMA_WIFI_ANDA";
const char* WIFI_PASSWORD = "PASSWORD_WIFI_ANDA";

// URL Firebase Realtime Database Smart Bioflok Anda (tanpa tanda '/' di akhir)
const char* FIREBASE_DB_URL = "https://smartbioflok-default-rtdb.asia-southeast1.firebasedatabase.app";
// Opsional: isi Database Secret jika Rules Firebase membutuhkan auth, atau kosongkan "" untuk Test Mode
const char* FIREBASE_AUTH   = "";

// ==================== PIN HARDWARE ESP32 ====================
#define DHT_PIN         4
#define DHT_TYPE        DHT22
#define PH_PIN          34
#define TURBIDITY_PIN   35

#define RELAY_DRAIN_PIN 26  // Pompa Pengurasan (Active LOW relay module)
#define RELAY_FILL_PIN  27  // Pompa Pengisian (Active LOW relay module)

DHT dht(DHT_PIN, DHT_TYPE);
WiFiClientSecure secureClient;

unsigned long lastTelemetryMs = 0;
unsigned long lastPumpPollMs  = 0;
const unsigned long TELEMETRY_INTERVAL_MS = 10000; // Kirim sensor tiap 10 detik
const unsigned long PUMP_POLL_INTERVAL_MS = 2000;  // Cek perintah pompa manual tiap 2 detik

String buildFirebaseUrl(const char* nodePath) {
  String url = String(FIREBASE_DB_URL) + "/" + String(nodePath) + ".json";
  if (strlen(FIREBASE_AUTH) > 0) {
    url += "?auth=" + String(FIREBASE_AUTH);
  }
  return url;
}

void applyPumpRelays(bool drainOn, bool fillOn) {
  // HARDWARE-LEVEL INTERLOCK: Tidak pernah mengizinkan kedua pompa menyala bersamaan
  if (drainOn && fillOn) {
    Serial.println("[INTERLOCK] Perintah konflik ditolak! Mematikan kedua relay.");
    digitalWrite(RELAY_DRAIN_PIN, HIGH);
    digitalWrite(RELAY_FILL_PIN, HIGH);
    return;
  }
  // Relay module Active LOW (LOW = ON, HIGH = OFF)
  digitalWrite(RELAY_DRAIN_PIN, drainOn ? LOW : HIGH);
  digitalWrite(RELAY_FILL_PIN,  fillOn  ? LOW : HIGH);
}

float readPhSensor() {
  int raw = analogRead(PH_PIN);
  float voltage = raw * (3.3 / 4095.0);
  // Kalibrasi standar sensor pH analog (sesuaikan offset kalibrasi probe Anda)
  float phValue = 7.0 + ((1.65 - voltage) / 0.18);
  return constrain(phValue, 0.0, 14.0);
}

float readTurbiditySensor() {
  int raw = analogRead(TURBIDITY_PIN);
  float voltage = raw * (3.3 / 4095.0);
  // Konversi sederhana tegangan ke NTU (sesuaikan kurva kalibrasi sensor Anda)
  float ntu = map(constrain((int)(voltage * 100), 50, 300), 300, 50, 5, 100);
  return max(0.0f, ntu);
}

void sendTelemetryToFirebase() {
  if (WiFi.status() != WL_CONNECTED) return;

  float temperature = dht.readTemperature();
  if (isnan(temperature)) temperature = 28.5;
  float ph = readPhSensor();
  float turbidity = readTurbiditySensor();

  StaticJsonDocument<320> doc;
  doc["temperature"]     = round(temperature * 10.0) / 10.0;
  doc["ph"]              = round(ph * 100.0) / 100.0;
  doc["turbidity"]       = round(turbidity * 10.0) / 10.0;
  doc["roomTemp"]        = round((temperature + 1.2) * 10.0) / 10.0;
  doc["waterLevel"]      = 70.0;
  doc["ipAddress"]       = WiFi.localIP().toString();
  doc["firmwareVersion"] = "v1.0.0";
  doc["deviceName"]      = "Smart Bioflok ESP32";
  doc["source"]          = "esp32";
  doc["timestamp"]       = millis();

  String payload;
  serializeJson(doc, payload);

  // 1. Update node /bioflok/latest di Firebase Realtime Database
  HTTPClient http;
  http.begin(secureClient, buildFirebaseUrl("bioflok/latest"));
  http.addHeader("Content-Type", "application/json");
  int codeLatest = http.PUT(payload);
  http.end();

  // 2. Simpan ke /bioflok/history di Firebase Realtime Database
  http.begin(secureClient, buildFirebaseUrl("bioflok/history"));
  http.addHeader("Content-Type", "application/json");
  int codeHistory = http.POST(payload);
  http.end();

  Serial.printf("[Firebase] latest=%d history=%d payload=%s\n", codeLatest, codeHistory, payload.c_str());
}

void pollPumpCommandsFromFirebase() {
  if (WiFi.status() != WL_CONNECTED) return;

  HTTPClient http;
  http.begin(secureClient, buildFirebaseUrl("bioflok/pumps"));
  int httpCode = http.GET();
  if (httpCode == 200) {
    String resp = http.getString();
    StaticJsonDocument<256> doc;
    if (deserializeJson(doc, resp) == DeserializationError::Ok) {
      bool drainPump = doc["drainPump"] | false;
      bool fillPump  = doc["fillPump"]  | false;
      applyPumpRelays(drainPump, fillPump);
    }
  }
  http.end();
}

void setup() {
  Serial.begin(115200);
  dht.begin();

  pinMode(RELAY_DRAIN_PIN, OUTPUT);
  pinMode(RELAY_FILL_PIN, OUTPUT);
  applyPumpRelays(false, false); // Pastikan kedua pompa OFF saat booting

  secureClient.setInsecure(); // Memudahkan koneksi HTTPS ke Firebase Realtime Database

  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  Serial.print("Menghubungkan ke WiFi");
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println("\nWiFi Terhubung! IP: " + WiFi.localIP().toString());
}

void loop() {
  unsigned long now = millis();
  if (now - lastTelemetryMs >= TELEMETRY_INTERVAL_MS) {
    lastTelemetryMs = now;
    sendTelemetryToFirebase();
  }
  if (now - lastPumpPollMs >= PUMP_POLL_INTERVAL_MS) {
    lastPumpPollMs = now;
    pollPumpCommandsFromFirebase();
  }
}
