/*
 * Smart Bioflok IoT - Firmware FINAL ESP32 (Sinkron 100% LCD 16x2 I2C <-> Firebase <-> Web Dashboard)
 * Board            : ESP32 DevKit 38-Pin + Expansion Shield HW-451
 * Sensor Utama     : DS18B20 (Suhu Air °C), pH-4502C (pH Air Analog), HC-SR04 (Volume & Ketinggian Air)
 * Sensor Pendukung : DHT22 (Suhu Udara °C & Kelembaban Udara % sekitar kolam)
 * Layar Lokal      : LCD 16x2 I2C (SDA = GPIO 21, SCL = GPIO 22, Auto-detect 0x27 / 0x3F)
 * Aktuator         : Relay 2-Channel (Pompa Pengurasan & Pompa Pengisian) - MANUAL + INTERLOCK
 * Database         : Firebase Realtime Database
 */

#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>
#include <Wire.h>
#include <LiquidCrystal_I2C.h>
#include <DHT.h>
#include <OneWire.h>
#include <DallasTemperature.h>

// ==================== KONFIGURASI WIFI & FIREBASE ====================
const char* WIFI_SSID     = "Maduraskuy";
const char* WIFI_PASSWORD = "sayagawad";

// URL Firebase Realtime Database Smart Bioflok Anda (tanpa tanda '/' di akhir)
const char* FIREBASE_DB_URL = "https://smartbioflok-default-rtdb.asia-southeast1.firebasedatabase.app";
// Opsional: isi Database Secret jika Rules Firebase membutuhkan auth, atau kosongkan "" untuk Test Mode
const char* FIREBASE_AUTH   = "";

// ==================== KALIBRASI SENSOR ====================
// Tegangan probe pH saat di air bersih / buffer pH 7.0 (sesuai hasil tes Anda: 1.925 V)
const float PH_VOLTAGE_NEUTRAL = 1.925;
const float PH_SLOPE           = 0.18;

// Jarak pemasangan sensor HC-SR04 dari dasar kolam (cm) — samakan dengan Web (100 cm)
const float SENSOR_HEIGHT_CM   = 100.0;

// ==================== PIN HARDWARE ESP32 (SHIELD HW-451) ====================
// Sisi Kiri Shield
#define DHT_PIN         4   // Sensor Suhu & Kelembaban Udara (DHT22)
#define DHT_TYPE        DHT22
#define TRIG_PIN        5   // HC-SR04 TRIG
#define ECHO_PIN        18  // HC-SR04 ECHO (lewat voltage divider 5V -> 3.3V: 1kΩ & 2kΩ)
#define DS18B20_PIN     19  // Sensor Suhu Air Waterproof (DS18B20 OneWire)
#define LCD_SDA_PIN     21  // LCD 16x2 I2C SDA
#define LCD_SCL_PIN     22  // LCD 16x2 I2C SCL

// Sisi Kanan Shield
#define RELAY_DRAIN_PIN 26  // Relay IN1 - Pompa Pengurasan (Active LOW)
#define RELAY_FILL_PIN  27  // Relay IN2 - Pompa Pengisian (Active LOW)
#define PH_PIN          34  // Sensor pH Analog pH-4502C (PO)

// ==================== OBJEK SENSOR & LCD ====================
DHT dht(DHT_PIN, DHT_TYPE);
OneWire oneWire(DS18B20_PIN);
DallasTemperature ds18b20(&oneWire);

LiquidCrystal_I2C lcd27(0x27, 16, 2);
LiquidCrystal_I2C lcd3F(0x3F, 16, 2);
LiquidCrystal_I2C* lcd = &lcd27;

// Nilai terbaru yang sudah dibulatkan (1 sumber nilai untuk LCD & Firebase/Web)
float latestWaterTemp   = 28.5;
float latestAirTemp     = 30.0;
float latestAirHumidity = 72.0;
float latestPh          = 7.0;
float latestPhVoltage   = 1.925;
float latestWaterLevel  = 0.0;
int   latestWaterPct    = 0;
bool  isDrainPumpOn     = false;
bool  isFillPumpOn      = false;
bool  lastFirebaseOk    = false;
bool  lcdShowPage2      = false;

unsigned long lastSyncMs      = 0;
unsigned long lastHistoryMs   = 0;
unsigned long lastPumpPollMs  = 0;
unsigned long lastWifiRetryMs = 0;

const unsigned long SYNC_INTERVAL_MS       = 3000;  // Baca sensor, update LCD, & kirim ke Firebase tiap 3 detik
const unsigned long HISTORY_INTERVAL_MS    = 15000; // Simpan riwayat grafik tiap 15 detik
const unsigned long PUMP_POLL_INTERVAL_MS  = 2000;  // Cek perintah pompa dari Web tiap 2 detik
const unsigned long WIFI_RETRY_INTERVAL_MS = 15000; // Sambung ulang WiFi otomatis jika terputus

String buildFirebaseUrl(const char* nodePath) {
  String url = String(FIREBASE_DB_URL) + "/" + String(nodePath) + ".json";
  if (strlen(FIREBASE_AUTH) > 0) {
    url += "?auth=" + String(FIREBASE_AUTH);
  }
  return url;
}

void initLcdAutoAddress() {
  Wire.begin(LCD_SDA_PIN, LCD_SCL_PIN);
  Wire.beginTransmission(0x3F);
  if (Wire.endTransmission() == 0) {
    lcd = &lcd3F;
    Serial.println("[LCD] LCD 16x2 I2C terdeteksi di alamat 0x3F");
  } else {
    lcd = &lcd27;
    Serial.println("[LCD] LCD 16x2 I2C menggunakan alamat 0x27");
  }
  lcd->init();
  lcd->backlight();
  lcd->clear();
  lcd->setCursor(0, 0);
  lcd->print(" SMART BIOFLOK  ");
  lcd->setCursor(0, 1);
  lcd->print("  ESP32 READY!  ");
}

void applyPumpRelays(bool drainOn, bool fillOn) {
  // HARDWARE-LEVEL INTERLOCK: Tidak pernah mengizinkan kedua pompa menyala bersamaan
  if (drainOn && fillOn) {
    Serial.println("[INTERLOCK] Perintah konflik ditolak! Mematikan kedua relay.");
    digitalWrite(RELAY_DRAIN_PIN, HIGH);
    digitalWrite(RELAY_FILL_PIN, HIGH);
    isDrainPumpOn = false;
    isFillPumpOn  = false;
    return;
  }
  // Relay module Active LOW (LOW = ON, HIGH = OFF)
  digitalWrite(RELAY_DRAIN_PIN, drainOn ? LOW : HIGH);
  digitalWrite(RELAY_FILL_PIN,  fillOn  ? LOW : HIGH);
  isDrainPumpOn = drainOn;
  isFillPumpOn  = fillOn;
}

float readPhSensor() {
  long sumRaw = 0;
  for (int i = 0; i < 20; i++) {
    sumRaw += analogRead(PH_PIN);
    delay(5);
  }
  float avgRaw = sumRaw / 20.0;
  latestPhVoltage = avgRaw * (3.3 / 4095.0);
  float phValue = 7.0 + ((PH_VOLTAGE_NEUTRAL - latestPhVoltage) / PH_SLOPE);
  return constrain(phValue, 0.0, 14.0);
}

float readWaterLevelCm() {
  float totalDistance = 0;
  int validCount = 0;

  for (int i = 0; i < 3; i++) {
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
    delay(25);
  }

  if (validCount == 0) {
    return 0.0;
  }

  float avgDistance = totalDistance / validCount;
  float waterLevel = SENSOR_HEIGHT_CM - avgDistance;
  return constrain(waterLevel, 0.0, SENSOR_HEIGHT_CM);
}

void readSensorsAndNormalize() {
  // 1. Baca DHT22 (Suhu & Kelembaban Udara)
  float airT = dht.readTemperature();
  float airH = dht.readHumidity();
  if (!isnan(airT)) latestAirTemp = round(airT * 10.0) / 10.0;
  if (!isnan(airH)) latestAirHumidity = round(airH * 10.0) / 10.0;

  // 2. Baca DS18B20 (Suhu Air Kolam)
  ds18b20.requestTemperatures();
  float waterT = ds18b20.getTempCByIndex(0);
  if (waterT != DEVICE_DISCONNECTED_C && waterT > -50.0 && waterT < 85.0) {
    latestWaterTemp = round(waterT * 10.0) / 10.0;
  } else {
    Serial.println("[DS18B20] Probe belum terbaca (cek kabel G19 / resistor 4.7k)");
  }

  // 3. Baca Sensor pH — dibulatkan 1 desimal agar SAMA PERSIS dengan Web Dashboard
  latestPh = round(readPhSensor() * 10.0) / 10.0;

  // 4. Baca Ultrasonik HC-SR04 & hitung % volume (sama persis dengan Web)
  latestWaterLevel = round(readWaterLevelCm());
  latestWaterPct   = constrain((int)round((latestWaterLevel / SENSOR_HEIGHT_CM) * 100.0), 0, 100);
}

void refreshLcdDisplay() {
  char row0[17];
  char row1[17];

  if (!lcdShowPage2) {
    // Halaman 1: Suhu Air, pH Air, Volume Air (%) & Ketinggian (cm)
    snprintf(row0, sizeof(row0), "T:%4.1fC  pH:%4.1f", latestWaterTemp, latestPh);
    snprintf(row1, sizeof(row1), "Air:%3d%% (%3.0fcm)", latestWaterPct, latestWaterLevel);
  } else {
    // Halaman 2: Suhu Udara, Kelembaban, Status Pompa & Status Sinkron Firebase
    const char* pumpStr = "OFF  ";
    if (isDrainPumpOn) pumpStr = "KURAS";
    else if (isFillPumpOn) pumpStr = "ISI  ";

    const char* fbStr = (WiFi.status() == WL_CONNECTED && lastFirebaseOk) ? "OK " : "ERR";
    snprintf(row0, sizeof(row0), "Udr:%4.1fC H:%3.0f%%", latestAirTemp, latestAirHumidity);
    snprintf(row1, sizeof(row1), "P:%s  FB:%s ", pumpStr, fbStr);
  }

  lcd->setCursor(0, 0);
  lcd->print(row0);
  lcd->setCursor(0, 1);
  lcd->print(row1);
  lcdShowPage2 = !lcdShowPage2;
}

void sendTelemetryToFirebase(bool saveHistory) {
  if (WiFi.status() != WL_CONNECTED) {
    lastFirebaseOk = false;
    return;
  }

  StaticJsonDocument<384> doc;
  doc["temperature"]     = latestWaterTemp;
  doc["ph"]              = latestPh;
  doc["waterLevel"]      = latestWaterLevel;
  doc["roomTemp"]        = latestAirTemp;
  doc["airHumidity"]     = latestAirHumidity;
  doc["ipAddress"]       = WiFi.localIP().toString();
  doc["firmwareVersion"] = "v1.4.0";
  doc["deviceName"]      = "Smart Bioflok ESP32";
  doc["source"]          = "esp32";
  doc["timestamp"]       = millis();

  String payload;
  serializeJson(doc, payload);

  // 1. Update /bioflok/latest secara real-time agar Web = LCD
  int codeLatest = -1;
  {
    WiFiClientSecure client;
    client.setInsecure();
    HTTPClient http;
    http.setTimeout(5000);
    if (http.begin(client, buildFirebaseUrl("bioflok/latest"))) {
      http.addHeader("Content-Type", "application/json");
      codeLatest = http.PUT(payload);
      http.end();
    }
  }
  lastFirebaseOk = (codeLatest == 200);

  // 2. Simpan ke /bioflok/history tiap 15 detik untuk grafik & riwayat
  int codeHistory = 0;
  if (saveHistory && lastFirebaseOk) {
    WiFiClientSecure clientHist;
    clientHist.setInsecure();
    HTTPClient httpHist;
    httpHist.setTimeout(5000);
    if (httpHist.begin(clientHist, buildFirebaseUrl("bioflok/history"))) {
      httpHist.addHeader("Content-Type", "application/json");
      codeHistory = httpHist.POST(payload);
      httpHist.end();
    }
  }

  Serial.printf("[SYNC] T=%.1fC | pH=%.1f (%.3fV) | Air=%d%%(%.0fcm) | Udr=%.1fC(%.0f%%) | FB latest=%d hist=%d\n",
                latestWaterTemp, latestPh, latestPhVoltage, latestWaterPct, latestWaterLevel,
                latestAirTemp, latestAirHumidity, codeLatest, codeHistory);
}

void pollPumpCommandsFromFirebase() {
  if (WiFi.status() != WL_CONNECTED) return;

  WiFiClientSecure client;
  client.setInsecure();
  HTTPClient http;
  http.setTimeout(4000);
  if (http.begin(client, buildFirebaseUrl("bioflok/pumps"))) {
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
}

void connectWiFiNonBlocking() {
  Serial.printf("[WiFi] Menghubungkan ke %s", WIFI_SSID);
  lcd->setCursor(0, 1);
  lcd->print("Connecting WiFi ");

  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

  unsigned long startAttempt = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - startAttempt < 8000) {
    delay(400);
    Serial.print(".");
  }

  if (WiFi.status() == WL_CONNECTED) {
    Serial.println("\n[WiFi] Terhubung! IP: " + WiFi.localIP().toString());
    lcd->setCursor(0, 1);
    lcd->print("WiFi Connected! ");
  } else {
    Serial.println("\n[WiFi] Belum terhubung — lanjut mode lokal, coba lagi otomatis.");
    lcd->setCursor(0, 1);
    lcd->print("Mode Lokal Aktif");
  }
  delay(800);
}

void setup() {
  Serial.begin(115200);
  analogReadResolution(12);
  analogSetPinAttenuation(PH_PIN, ADC_11db);

  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);

  pinMode(RELAY_DRAIN_PIN, OUTPUT);
  pinMode(RELAY_FILL_PIN, OUTPUT);
  applyPumpRelays(false, false); // Pastikan kedua relay OFF saat booting

  initLcdAutoAddress();
  dht.begin();
  ds18b20.begin();

  connectWiFiNonBlocking();

  readSensorsAndNormalize();
  sendTelemetryToFirebase(true);
  refreshLcdDisplay();
}

void loop() {
  unsigned long now = millis();

  // Baca sensor -> Kirim ke Firebase -> Update LCD dengan angka yang 100% sama tiap 3 detik
  if (now - lastSyncMs >= SYNC_INTERVAL_MS) {
    lastSyncMs = now;
    readSensorsAndNormalize();

    bool saveHistory = (now - lastHistoryMs >= HISTORY_INTERVAL_MS);
    if (saveHistory) lastHistoryMs = now;
    sendTelemetryToFirebase(saveHistory);

    refreshLcdDisplay();
  }

  if (now - lastPumpPollMs >= PUMP_POLL_INTERVAL_MS) {
    lastPumpPollMs = now;
    pollPumpCommandsFromFirebase();
  }

  if (WiFi.status() != WL_CONNECTED && now - lastWifiRetryMs >= WIFI_RETRY_INTERVAL_MS) {
    lastWifiRetryMs = now;
    WiFi.disconnect();
    WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  }
}
