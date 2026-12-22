# Smart Bioflok IoT

Sistem Monitoring & Kontrol Budidaya Ikan berbasis IoT (ESP32, React + Vite, Express + WebSocket, Firebase).

## Fitur Utama
- Monitoring parameter kualitas air secara real-time (WebSocket)
- Kontrol perangkat & otomasi budidaya bioflok
- Integrasi mikrokontroler ESP32 (`esp32/smart_bioflok_esp32.ino`)
- Sinkronisasi Firebase & notifikasi WhatsApp
- Export laporan ke PDF

## Menjalankan Proyek

1. Salin `.env.example` menjadi `.env` dan sesuaikan konfigurasinya.
2. Install dependensi:
   ```bash
   npm install
   ```
3. Jalankan mode pengembangan (server + client):
   ```bash
   npm run dev
   ```
