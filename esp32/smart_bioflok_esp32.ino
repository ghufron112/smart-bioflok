/*
 * Smart Bioflok IoT - Firmware ESP32 (Terintegrasi Firebase Realtime Database)
 * Sensor Utama     : Suhu Air, pH Air (Analog), Ultrasonik HC-SR04 (Ketinggian & Volume Air)
 * Sensor Pendukung : DHT22 (Suhu Udara °C & Kelembaban Udara % sekitar kolam)
 * Aktuator         : Relay 2-Channel (Pompa Pengurasan & Pompa Pengisian) - MANUAL + INTERLOCK
 * Database         : Firebase Realtime Database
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

// ==================== KONFIGURASI KOLAM (HC-SR04) ====================
// Jarak pemasangan sensor HC-SR04 dari dasar kolam (cm) — sesuaikan dengan kolam Anda
const float SENSOR_HEIGHT_CM = 100.0;

// ==================== PIN HARDWARE ESP32 ====================
#define DHT_PIN         4
#define DHT_TYPE        DHT22
#define PH_PIN          34
#define TRIG_PIN        5   // HC-SR04 TRIG
#define ECHO_PIN        18  // HC-SR04 ECHO (gunakan voltage divider 5V -> 3.3V pada pin ECHO)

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

float readWaterLevelCm() {
  // Ambil rata-rata 5 pembacaan HC-SR04 agar stabil terhadap riak air
  float totalDistance = 0;
  int validCount = 0;

  for (int i = 0; i < 5; i++) {
    digitalWrite(TRIG_PIN, LOW);
    delayMicroseconds(2);
    digitalWrite(TRIG_PIN, HIGH);
    delayMicroseconds(10);
    digitalWrite(TRIG_PIN, LOW);

    long duration = pulseIn(ECHO_PIN, HIGH, 30000); // timeout 30 ms (~5 m)
    if (duration > 0) {
      float distanceCm = (duration * 0.0343) / 2.0;
      totalDistance += distanceCm;
      validCount++;
    }
    delay(40);
  }

  if (validCount == 0) {
    return 0.0; // Sensor tidak mendeteksi pantulan
  }

  float avgDistance = totalDistance / validCount;
  float waterLevel = SENSOR_HEIGHT_CM - avgDistance;
  return constrain(waterLevel, 0.0, SENSOR_HEIGHT_CM);
}

void sendTelemetryToFirebase() {
  if (WiFi.status() != WL_CONNECTED) return;

  // Sensor pendukung udara: DHT22 (Suhu Udara & Kelembaban Udara)
  float airTemp = dht.readTemperature();
  float airHumidity = dht.readHumidity();
  if (isnan(airTemp)) airTemp = 30.0;
  if (isnan(airHumidity)) airHumidity = 72.0;

  // Sensor utama kolam (ganti waterTemp dengan pembacaan DS18B20 jika menggunakan probe air terpisah)
  float waterTemp = constrain(airTemp - 1.5, 20.0, 35.0);
  float ph = readPhSensor();
  float waterLevel = readWaterLevelCm();

  StaticJsonDocument<384> doc;
  doc["temperature"]     = round(waterTemp * 10.0) / 10.0;
  doc["ph"]              = round(ph * 100.0) / 100.0;
  doc["waterLevel"]      = round(waterLevel * 10.0) / 10.0;
  doc["roomTemp"]        = round(airTemp * 10.0) / 10.0;
  doc["airHumidity"]     = round(airHumidity * 10.0) / 10.0;
  doc["ipAddress"]       = WiFi.localIP().toString();
  doc["firmwareVersion"] = "v1.2.0";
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

  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);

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
