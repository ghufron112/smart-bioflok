import React from 'react';
import { Thermometer, Waves, Clock, Activity, Wind, Droplets } from 'lucide-react';
import { PhDropletIcon } from '../components/Icons';
import { SingleSensorChart } from '../components/SensorCharts';
import { WaterTankCylinder } from '../components/WaterTankGauge';
import { formatUptime } from '../hooks/useBioflokData';

const PERIODS = [
  { id: '1h', label: '1 Jam' },
  { id: '6h', label: '6 Jam' },
  { id: '12h', label: '12 Jam' },
  { id: '24h', label: '24 Jam' },
];

export default function MonitoringPage({ state, history, range, onRangeChange }) {
  const { latest, condition, uptimeSeconds, connection, pumps } = state;
  const isNormal = condition?.status === 'Normal';

  return (
    <div className="space-y-4 relative z-10">
      <div className="dashboard-card rounded-[16px] p-4 sm:p-6 space-y-5">
        {/* Top bar matching Image 1: Monitoring Sensor + 1 Jam / 6 Jam / 12 Jam / 24 Jam */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#eaf1fa]">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-blue-50 text-[#1677ff] flex items-center justify-center shrink-0">
              <Activity className="w-4.5 h-4.5" />
            </span>
            <div>
              <h2 className="text-[16px] sm:text-[17px] font-extrabold text-[#0f2755] leading-tight">
                Monitoring Sensor
              </h2>
              <p className="text-[11.5px] sm:text-[12px] text-[#64748b]">
                Detail pembacaan dan grafik real-time masing-masing sensor air
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 bg-[#f1f6fd] p-1 rounded-full border border-[#e0ebf9] w-full sm:w-auto justify-between sm:justify-start">
            {PERIODS.map((p) => {
              const active = range === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onRangeChange(p.id)}
                  className={`flex-1 sm:flex-none px-2.5 sm:px-3.5 py-1.5 rounded-full text-[11.5px] sm:text-[12px] font-semibold transition-all whitespace-nowrap ${
                    active
                      ? 'bg-[#1677ff] text-white shadow-xs'
                      : 'text-[#475569] hover:text-[#0f2755] hover:bg-white/70'
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 3 Separate Sensor Detail Cards matching Image 1 */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {/* 1. Suhu Air */}
          <div className="rounded-2xl bg-[#f7fbff] border border-[#dceafa] p-4 flex flex-col justify-between">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-11 h-11 rounded-xl bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-500 shrink-0">
                <Thermometer className="w-6 h-6" />
              </div>
              <div>
                <div className="text-[12.5px] font-semibold text-[#475569]">Suhu Air (°C)</div>
                <div className="text-[24px] font-extrabold text-[#0f2755] leading-tight">
                  {latest.temperature.toFixed(1)} °C
                </div>
              </div>
            </div>
            <SingleSensorChart
              history={history}
              dataKey="temperature"
              label="Suhu Air (°C)"
              color="#2563eb"
              fillRgba="rgba(37, 99, 235, 0.18)"
              minY={20}
              maxY={35}
              stepSize={5}
              height={185}
            />
          </div>

          {/* 2. pH Air */}
          <div className="rounded-2xl bg-[#f6fdf9] border border-[#d4f2e3] p-4 flex flex-col justify-between">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center shrink-0">
                <PhDropletIcon className="w-8 h-8" />
              </div>
              <div>
                <div className="text-[12.5px] font-semibold text-[#475569]">pH Air</div>
                <div className="text-[24px] font-extrabold text-[#0f2755] leading-tight">
                  {latest.ph.toFixed(1)}
                </div>
              </div>
            </div>
            <SingleSensorChart
              history={history}
              dataKey="ph"
              label="pH Air"
              color="#22c55e"
              fillRgba="rgba(34, 197, 94, 0.18)"
              minY={6.5}
              maxY={8.0}
              stepSize={0.5}
              height={185}
            />
          </div>

          {/* 3. Volume & Ketinggian Air (Tabung 3D + Grafik) - HC-SR04 */}
          <div className="md:col-span-2 xl:col-span-1 rounded-2xl bg-[#f5faff] border border-[#d6e8fb] p-4 flex flex-col justify-between gap-3">
            <div>
              <div className="text-[12.5px] font-semibold text-[#475569] mb-2">
                Volume Air Kolam (Tabung HC-SR04)
              </div>
              <div className="rounded-xl bg-white/85 border border-[#e0eefc] p-3 flex items-center justify-center">
                <WaterTankCylinder
                  waterLevel={latest.waterLevel}
                  isFilling={pumps?.fillPump}
                  isDraining={pumps?.drainPump}
                  compact
                />
              </div>
            </div>
            <SingleSensorChart
              history={history}
              dataKey="waterLevel"
              label="Ketinggian Air (cm)"
              color="#f59e0b"
              fillRgba="rgba(245, 158, 11, 0.18)"
              minY={0}
              maxY={100}
              stepSize={25}
              height={130}
            />
          </div>
        </div>

        {/* Sensor Pendukung: Udara Lingkungan (DHT22) */}
        <div className="pt-2 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-lg bg-cyan-50 text-cyan-600 flex items-center justify-center shrink-0">
                <Wind className="w-4 h-4" />
              </span>
              <div>
                <h3 className="text-[14.5px] font-extrabold text-[#0f2755] leading-tight">
                  Sensor Udara Lingkungan
                </h3>
                <p className="text-[11.5px] text-[#64748b]">
                  Pemantauan suhu dan kelembaban udara sekitar kolam bioflok
                </p>
              </div>
            </div>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-cyan-50 text-cyan-700 border border-cyan-200">
              Sensor Pendukung
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Suhu Udara DHT22 */}
            <div className="rounded-2xl bg-[#fff7f8] border border-[#fbdce2] p-4 flex flex-col justify-between">
              <div className="flex items-center justify-between gap-3 mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-rose-100/80 border border-rose-200 flex items-center justify-center text-rose-500 shrink-0">
                    <Thermometer className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-[12px] font-semibold text-[#475569]">Suhu Udara (°C)</div>
                    <div className="text-[23px] font-extrabold text-[#0f2755] leading-tight tabular-nums">
                      {latest.roomTemp.toFixed(1)} °C
                    </div>
                  </div>
                </div>
                <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-white text-rose-600 border border-rose-200">
                  Ambien
                </span>
              </div>
              <SingleSensorChart
                history={history}
                dataKey="roomTemp"
                label="Suhu Udara (°C)"
                color="#f43f5e"
                fillRgba="rgba(244, 63, 94, 0.16)"
                minY={20}
                maxY={40}
                stepSize={5}
                height={155}
              />
            </div>

            {/* Kelembaban Udara DHT22 */}
            <div className="rounded-2xl bg-[#f3fcfe] border border-[#cdeef6] p-4 flex flex-col justify-between">
              <div className="flex items-center justify-between gap-3 mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-cyan-100/80 border border-cyan-200 flex items-center justify-center text-cyan-600 shrink-0">
                    <Droplets className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-[12px] font-semibold text-[#475569]">Kelembaban Udara (%)</div>
                    <div className="text-[23px] font-extrabold text-[#0f2755] leading-tight tabular-nums">
                      {Number(latest.airHumidity ?? 72).toFixed(1)} %
                    </div>
                  </div>
                </div>
                <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-white text-cyan-700 border border-cyan-200">
                  RH %
                </span>
              </div>
              <SingleSensorChart
                history={history}
                dataKey="airHumidity"
                label="Kelembaban Udara (%)"
                color="#06b6d4"
                fillRgba="rgba(6, 182, 212, 0.18)"
                minY={40}
                maxY={100}
                stepSize={15}
                height={155}
              />
            </div>
          </div>
        </div>

        {/* Bottom 3 Info Cards matching Image 1 */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 pt-1">
          <div className="rounded-xl bg-[#f3f8fe] border border-[#dce9f8] px-4 py-3.5 flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-sky-100 text-sky-600 flex items-center justify-center shrink-0">
              <Waves className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[12px] font-medium text-[#5c7295]">Kondisi Air</div>
              <div
                className={`text-[16px] font-extrabold ${
                  isNormal
                    ? 'text-emerald-600'
                    : condition.status === 'Peringatan'
                      ? 'text-amber-600'
                      : 'text-rose-600'
                }`}
              >
                {condition.status}
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-[#f3f8fe] border border-[#dce9f8] px-4 py-3.5 flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-cyan-100 text-cyan-600 flex items-center justify-center shrink-0">
              <Wind className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[12px] font-medium text-[#5c7295]">Udara Sekitar</div>
              <div className="text-[15.5px] font-extrabold text-[#0f2755] tabular-nums">
                {latest.roomTemp.toFixed(1)} °C · {Number(latest.airHumidity ?? 72).toFixed(0)}%
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-[#f3f8fe] border border-[#dce9f8] px-4 py-3.5 flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[12px] font-medium text-[#5c7295]">Uptime Sistem</div>
              <div className="text-[16px] font-extrabold text-[#0f2755]">
                {formatUptime(uptimeSeconds)}
              </div>
            </div>
          </div>
        </div>

        {connection?.simulationMode && (
          <div className="text-[12px] text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-4 py-2.5 flex items-center justify-between">
            <span>
              <strong>Catatan:</strong> Grafik saat ini menampilkan data simulasi pengembangan karena perangkat ESP32 belum mengirimkan telemetri.
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
