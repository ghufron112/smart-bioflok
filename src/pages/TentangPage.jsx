import React from 'react';
import { Info, Cpu, Thermometer, Droplets, Waves, Wind, ShieldCheck, Code2, UserCheck } from 'lucide-react';
import { BioflokLogo } from '../components/Icons';

export default function TentangPage() {
  return (
    <div className="space-y-4 relative z-10">
      <div className="dashboard-card rounded-[16px] p-4 sm:p-6 space-y-5 sm:space-y-6">
        {/* Header Hero */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 pb-5 border-b border-[#eaf1fa]">
          <div className="w-16 h-16 rounded-2xl bg-[#0b2458] flex items-center justify-center shrink-0 shadow-md">
            <BioflokLogo className="w-13 h-13" />
          </div>
          <div>
            <h2 className="text-[20px] font-extrabold text-[#0f2755]">
              Smart Bioflok IoT
            </h2>
            <p className="text-[13.5px] font-semibold text-[#1677ff]">
              Monitoring &amp; Kontrol Sistem Budidaya Ikan Berbasis Internet of Things
            </p>
            <p className="text-[13px] text-[#475569] mt-1.5 leading-relaxed max-w-3xl">
              Smart Bioflok IoT adalah aplikasi web dashboard untuk memantau kualitas dan ketinggian air kolam bioflok secara real-time (suhu air, pH air, dan ketinggian air via sensor ultrasonik HC-SR04) serta mengendalikan pompa pengurasan dan pengisian secara manual melalui mikrokontroler ESP32 dengan pengaman interlock.
            </p>
          </div>
        </div>

        {/* Tujuan Pengembangan & Hardware */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="rounded-2xl bg-[#f5f9ff] border border-[#dce9f8] p-5 space-y-3">
            <div className="flex items-center gap-2 text-[15px] font-bold text-[#0f2755]">
              <Info className="w-4.5 h-4.5 text-[#1677ff]" />
              <h3>Tujuan Pengembangan</h3>
            </div>
            <ul className="space-y-2 text-[13px] text-[#334155] list-disc pl-5 leading-relaxed">
              <li>Mempermudah pembudidaya ikan memantau parameter kualitas air kolam bioflok secara real-time melalui perangkat laptop, tablet, maupun smartphone.</li>
              <li>Menyediakan pencatatan histori kualitas air secara terstruktur dengan fitur filter tanggal dan ekspor laporan PDF.</li>
              <li>Memberikan peringatan dini via WhatsApp ketika suhu, pH, atau ketinggian air melewati batas aman.</li>
              <li>Menyediakan kendali pompa pengurasan dan pengisian secara <strong>manual</strong> yang dilengkapi sistem <strong>interlock</strong> guna mencegah konflik kerja pompa.</li>
            </ul>
          </div>

          <div className="rounded-2xl bg-[#f5f9ff] border border-[#dce9f8] p-5 space-y-3">
            <div className="flex items-center gap-2 text-[15px] font-bold text-[#0f2755]">
              <Cpu className="w-4.5 h-4.5 text-[#1677ff]" />
              <h3>Perangkat Keras (Hardware)</h3>
            </div>
            <div className="space-y-2.5 text-[13px] text-[#334155]">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-0.5 sm:gap-4 py-1.5 border-b border-[#e3eefb]">
                <span className="text-[#5c7295]">Mikrokontroler Utama</span>
                <span className="font-bold text-[#0f2755] sm:text-right">ESP32 DevKit V1 (WiFi)</span>
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-0.5 sm:gap-4 py-1.5 border-b border-[#e3eefb]">
                <span className="text-[#5c7295]">Aktuator Pompa</span>
                <span className="font-bold text-[#0f2755] sm:text-right">Relay 2-Channel (Pengurasan &amp; Pengisian)</span>
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-0.5 sm:gap-4 py-1.5 border-b border-[#e3eefb]">
                <span className="text-[#5c7295]">Sistem Pengaman</span>
                <span className="font-bold text-emerald-600 flex items-center gap-1 sm:justify-end">
                  <ShieldCheck className="w-4 h-4 shrink-0" /> Interlock Hardware &amp; Software
                </span>
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-0.5 sm:gap-4 py-1.5">
                <span className="text-[#5c7295]">Komunikasi Data</span>
                <span className="font-bold text-[#0f2755] sm:text-right">Firebase Realtime DB &amp; WebSocket</span>
              </div>
            </div>
          </div>
        </div>

        {/* Informasi Sensor yang Digunakan */}
        <div className="space-y-3">
          <h3 className="text-[15px] font-bold text-[#0f2755]">Sensor yang Digunakan</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="card-suhu rounded-2xl p-4 space-y-1.5">
              <div className="flex items-center gap-2 font-bold text-[#0f2755] text-[14px]">
                <Thermometer className="w-4.5 h-4.5 text-[#1677ff]" />
                <span>Sensor Suhu Air</span>
              </div>
              <p className="text-[12.5px] text-[#334155] leading-relaxed">
                Membaca suhu air kolam secara digital untuk menjaga kestabilan temperatur budidaya bioflok (rentang optimal 25–30 °C).
              </p>
            </div>

            <div className="card-ph rounded-2xl p-4 space-y-1.5">
              <div className="flex items-center gap-2 font-bold text-[#0f2755] text-[14px]">
                <Droplets className="w-4.5 h-4.5 text-emerald-600" />
                <span>Sensor pH Air</span>
              </div>
              <p className="text-[12.5px] text-[#334155] leading-relaxed">
                Mengukur tingkat keasaman dan kebasaan air kolam (skala 0–14) untuk memastikan kondisi optimal ikan dan bakteri flok (pH 6.5–8.0).
              </p>
            </div>

            <div className="card-turbidity rounded-2xl p-4 space-y-1.5">
              <div className="flex items-center gap-2 font-bold text-[#0f2755] text-[14px]">
                <Waves className="w-4.5 h-4.5 text-violet-600" />
                <span>Ultrasonik HC-SR04</span>
              </div>
              <p className="text-[12.5px] text-[#334155] leading-relaxed">
                Mengukur ketinggian dan persentase volume air kolam (0–100%) secara non-kontak untuk membantu kontrol pompa pengurasan dan pengisian.
              </p>
            </div>

            <div className="card-koneksi rounded-2xl p-4 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-bold text-[#0f2755] text-[14px]">
                  <Wind className="w-4.5 h-4.5 text-cyan-600" />
                  <span>Sensor Udara</span>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/80 text-cyan-700 border border-cyan-200">
                  Pendukung
                </span>
              </div>
              <p className="text-[12.5px] text-[#334155] leading-relaxed">
                Sensor pendukung untuk memantau suhu udara (°C) dan kelembaban relatif (%) lingkungan sekitar kolam bioflok secara real-time.
              </p>
            </div>
          </div>
        </div>

        {/* Integrasi API & Informasi Pengembang */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="rounded-2xl bg-[#f8fbff] border border-[#dce9f8] p-5 space-y-2.5">
            <div className="flex items-center gap-2 text-[14.5px] font-bold text-[#0f2755]">
              <Code2 className="w-4.5 h-4.5 text-[#1677ff]" />
              <h3>Endpoint Integrasi ESP32</h3>
            </div>
            <div className="text-[12.5px] space-y-2 font-mono bg-[#0b2458] text-blue-100 rounded-xl p-3.5 overflow-x-auto">
              <div><span className="text-orange-400">FIREBASE</span> /bioflok/latest &amp; /bioflok/history</div>
              <div className="text-blue-300/90 text-[11.5px]">
                {'{ "temperature": 28.5, "ph": 7.2, "waterLevel": 70.0, "roomTemp": 30.1, "airHumidity": 72.0, "source": "esp32" }'}
              </div>
              <div className="pt-1"><span className="text-sky-400">FIREBASE</span> /bioflok/pumps (Manual + Interlock)</div>
              <div className="text-blue-300/90 text-[11.5px]">
                {'{ "drainPump": false, "fillPump": false, "interlockActive": true }'}
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-[#f8fbff] border border-[#dce9f8] p-5 flex flex-col justify-between space-y-3">
            <div className="flex items-center gap-2 text-[14.5px] font-bold text-[#0f2755]">
              <UserCheck className="w-4.5 h-4.5 text-[#1677ff]" />
              <h3>Informasi Pengembang</h3>
            </div>
            <div className="space-y-1.5 text-[13px] text-[#334155]">
              <div><strong>Proyek:</strong> Tugas Akhir – Smart Bioflok IoT</div>
              <div><strong>Teknologi:</strong> React, Tailwind CSS, Chart.js, Firebase Realtime Database, Node.js, Express, WebSocket, SQLite, ESP32</div>
              <div><strong>Versi Aplikasi:</strong> v1.0.0</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
