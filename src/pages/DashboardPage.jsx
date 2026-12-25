import React from 'react';
import {
  BarChart3,
  Settings,
  FileText,
  Database,
  RefreshCw,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  Droplets,
  Waves,
  Thermometer,
  Wind,
  Clock,
  Lightbulb,
} from 'lucide-react';
import {
  WaterDropletIcon,
  PhDropletIcon,
  WifiSignalIcon,
  DrainPumpIcon,
  FillPumpIcon,
  SparklineSvg,
} from '../components/Icons';
import PumpToggle from '../components/PumpToggle';
import { CombinedSensorChart } from '../components/SensorCharts';
import {
  MiniWaterTankIcon,
  WaterTankCylinder,
  calcWaterVolumePercent,
} from '../components/WaterTankGauge';
import { formatTimeHM, formatTimeHMS, formatUptime } from '../hooks/useBioflokData';

const PERIODS = [
  { id: '1h', label: '1 Jam' },
  { id: '6h', label: '6 Jam' },
  { id: '12h', label: '12 Jam' },
  { id: '24h', label: '24 Jam' },
];

export default function DashboardPage({
  state,
  history,
  range,
  onRangeChange,
  onTogglePump,
  loadingPump,
  onNavigate,
  onRefresh,
}) {
  const { latest, deltas, connection, pumps, condition, uptimeSeconds, recentReadings } = state;

  const tempSpark = history.slice(-12).map((h) => h.temperature);
  const phSpark = history.slice(-12).map((h) => h.ph);
  const levelSpark = history.slice(-12).map((h) => h.waterLevel);
  const levelDelta = deltas?.waterLevel ?? 0;
  const waterPercent = calcWaterVolumePercent(latest.waterLevel);

  const isOnline = connection?.online ?? true;
  const isNormal = condition?.status === 'Normal';

  return (
    <div className="space-y-4 relative z-10">
      {/* ==================== ROW 1: 4 METRIC SUMMARY CARDS ==================== */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        {/* Card 1: Suhu Air */}
        <div className="card-suhu rounded-[14px] px-4 py-3.5 shadow-card flex items-center justify-between gap-2 transition-shadow hover:shadow-card-hover">
          <div className="flex items-center gap-3 min-w-0">
            <WaterDropletIcon className="w-11 h-11 shrink-0 drop-shadow-xs" />
            <div className="min-w-0">
              <div className="text-[12.5px] font-semibold text-[#2d4a7c]">Suhu Air</div>
              <div className="text-[23px] font-extrabold text-[#0f2755] leading-tight tracking-tight">
                {latest.temperature.toFixed(1)} °C
              </div>
              <div
                className={`text-[11.5px] font-semibold mt-0.5 flex items-center gap-1 ${
                  deltas.temperature >= 0 ? 'text-emerald-600' : 'text-blue-600'
                }`}
              >
                <span>{deltas.temperature >= 0 ? '▲' : '▼'}</span>
                <span>
                  {deltas.temperature >= 0 ? `+${deltas.temperature.toFixed(1)}` : deltas.temperature.toFixed(1)} °C
                </span>
              </div>
            </div>
          </div>
          <SparklineSvg data={tempSpark} color="#2563eb" className="w-16 h-9 shrink-0" />
        </div>

        {/* Card 2: pH Air */}
        <div className="card-ph rounded-[14px] px-4 py-3.5 shadow-card flex items-center justify-between gap-2 transition-shadow hover:shadow-card-hover">
          <div className="flex items-center gap-3 min-w-0">
            <PhDropletIcon className="w-11 h-11 shrink-0 drop-shadow-xs" />
            <div className="min-w-0">
              <div className="text-[12.5px] font-semibold text-[#1d5e48]">pH Air</div>
              <div className="text-[23px] font-extrabold text-[#0f2755] leading-tight tracking-tight">
                {latest.ph.toFixed(1)}
              </div>
              <div
                className={`text-[11.5px] font-semibold mt-0.5 flex items-center gap-1 ${
                  deltas.ph >= 0 ? 'text-emerald-600' : 'text-blue-600'
                }`}
              >
                <span>{deltas.ph >= 0 ? '▲' : '▼'}</span>
                <span>{deltas.ph >= 0 ? `+${deltas.ph.toFixed(1)}` : deltas.ph.toFixed(1)}</span>
              </div>
            </div>
          </div>
          <SparklineSvg data={phSpark} color="#22c55e" className="w-16 h-9 shrink-0" />
        </div>

        {/* Card 3: Volume Air (HC-SR04) */}
        <div className="card-turbidity rounded-[14px] px-4 py-3.5 shadow-card flex items-center justify-between gap-2 transition-shadow hover:shadow-card-hover">
          <div className="flex items-center gap-3 min-w-0">
            <MiniWaterTankIcon waterLevel={latest.waterLevel} className="w-11 h-12 shrink-0 drop-shadow-xs" />
            <div className="min-w-0">
              <div className="text-[12.5px] font-semibold text-[#4c348c]">Volume Air</div>
              <div className="text-[23px] font-extrabold text-[#0f2755] leading-tight tracking-tight flex items-baseline gap-1.5">
                <span>{waterPercent}%</span>
                <span className="text-[12px] font-semibold text-[#5b4799]">
                  ({Number(latest.waterLevel).toFixed(0)} cm)
                </span>
              </div>
              <div
                className={`text-[11.5px] font-semibold mt-0.5 flex items-center gap-1 ${
                  levelDelta >= 0 ? 'text-emerald-600' : 'text-blue-600'
                }`}
              >
                <span>{levelDelta >= 0 ? '▲' : '▼'}</span>
                <span>
                  {levelDelta >= 0 ? `+${levelDelta.toFixed(1)}` : levelDelta.toFixed(1)} cm
                </span>
              </div>
            </div>
          </div>
          <SparklineSvg data={levelSpark} color="#7c3aed" className="w-16 h-9 shrink-0" />
        </div>

        {/* Card 4: Status Koneksi */}
        <div className="card-koneksi rounded-[14px] px-4 py-3.5 shadow-card flex items-center justify-between gap-2 transition-shadow hover:shadow-card-hover">
          <div className="flex items-center gap-3 min-w-0">
            <WifiSignalIcon online={isOnline} className="w-11 h-11 shrink-0" />
            <div className="min-w-0">
              <div className="text-[12.5px] font-semibold text-[#175e56]">Status Koneksi</div>
              <div
                className={`text-[22px] font-extrabold leading-tight ${
                  isOnline ? 'text-[#16a34a]' : 'text-rose-600'
                }`}
              >
                {isOnline ? 'Online' : 'Offline'}
              </div>
              <div className="text-[11.5px] font-medium text-[#5a728e] mt-0.5">
                {connection.secondsAgo} detik lalu
              </div>
            </div>
          </div>
          <div
            className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-white shadow-xs ${
              isOnline ? 'bg-[#16a34a]' : 'bg-rose-500'
            }`}
          >
            {isOnline ? <CheckCircle2 className="w-5 h-5" /> : <AlertTriangle className="w-5 h-5" />}
          </div>
        </div>
      </div>

      {/* ==================== ROW 2: GRAFIK MONITORING + KONTROL POMPA ==================== */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* Left: Grafik Monitoring Sensor (~65%) */}
        <div className="xl:col-span-8 dashboard-card rounded-[14px] p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-[#1677ff]" />
              <h3 className="text-[15.5px] font-bold text-[#0f2755]">Grafik Monitoring Sensor</h3>
            </div>

            {/* Period selector pills: 1 Jam, 6 Jam, 12 Jam, 24 Jam */}
            <div className="flex items-center gap-1 bg-[#f1f6fd] p-1 rounded-full border border-[#e0ebf9] w-full sm:w-auto justify-between sm:justify-start">
              {PERIODS.map((p) => {
                const active = range === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onRangeChange(p.id)}
                    className={`flex-1 sm:flex-none px-2.5 sm:px-3 py-1 rounded-full text-[11.5px] sm:text-[12px] font-semibold transition-all whitespace-nowrap ${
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

          <CombinedSensorChart history={history} height={225} />
        </div>

        {/* Right: Kontrol Pompa (~35%) */}
        <div className="xl:col-span-4 dashboard-card rounded-[14px] p-4 sm:p-5 flex flex-col">
          <div className="flex items-center justify-between mb-3.5">
            <div className="flex items-center gap-2">
              <Settings className="w-5 h-5 text-[#0f2755]" />
              <h3 className="text-[15.5px] font-bold text-[#0f2755]">Kontrol Pompa</h3>
            </div>
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-100">
              Manual
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1">
            {/* Pompa Pengurasan */}
            <div className="pump-subcard rounded-xl p-3.5 flex flex-col items-center justify-between text-center">
              <div className="flex flex-col items-center">
                <DrainPumpIcon active={pumps.drainPump} className="w-14 h-12 mb-2" />
                <div className="text-[13.5px] font-bold text-[#0f2755] leading-snug">
                  Pompa Pengurasan
                </div>
                <div className="text-[11.5px] text-[#64748b] mt-0.5">Menguras air kolam</div>
              </div>

              <div className="my-4">
                <PumpToggle
                  active={pumps.drainPump}
                  disabled={loadingPump}
                  onToggle={(next) => onTogglePump('drain', next)}
                />
              </div>

              <div className="flex items-center gap-1.5 text-[11.5px] font-medium text-[#334155]">
                <span
                  className={`w-2 h-2 rounded-full ${
                    pumps.drainPump ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
                  }`}
                />
                <span>
                  {pumps.drainPump
                    ? `Aktif sejak ${formatTimeHM(pumps.drainStartedAt)}`
                    : 'Siap digunakan'}
                </span>
              </div>
            </div>

            {/* Pompa Pengisian */}
            <div className="pump-subcard rounded-xl p-3.5 flex flex-col items-center justify-between text-center">
              <div className="flex flex-col items-center">
                <FillPumpIcon active={pumps.fillPump} className="w-14 h-12 mb-2" />
                <div className="text-[13.5px] font-bold text-[#0f2755] leading-snug">
                  Pompa Pengisian
                </div>
                <div className="text-[11.5px] text-[#64748b] mt-0.5">Mengisi air kolam</div>
              </div>

              <div className="my-4">
                <PumpToggle
                  active={pumps.fillPump}
                  disabled={loadingPump}
                  onToggle={(next) => onTogglePump('fill', next)}
                />
              </div>

              <div className="flex items-center gap-1.5 text-[11.5px] font-medium text-[#334155]">
                <span
                  className={`w-2 h-2 rounded-full ${
                    pumps.fillPump ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
                  }`}
                />
                <span>
                  {pumps.fillPump
                    ? `Aktif sejak ${formatTimeHM(pumps.fillStartedAt)}`
                    : 'Siap digunakan'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ==================== ROW 3: INFORMASI SISTEM | DATA TERBARU | RIWAYAT DATA ==================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Card 1: Informasi Sistem */}
        <div className="lg:col-span-4 dashboard-card rounded-[14px] p-4 sm:p-5">
          <div className="flex items-center gap-2 mb-3.5">
            <FileText className="w-4.5 h-4.5 text-[#1677ff]" />
            <h3 className="text-[15px] font-bold text-[#0f2755]">Informasi Sistem</h3>
          </div>

          <div className="divide-y divide-[#edf3fb] text-[13px]">
            <div className="py-2.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 text-[#334155] font-medium">
                <span className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Droplets className="w-4 h-4" />
                </span>
                <span>Kondisi Air</span>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[12px] font-bold ${
                  isNormal
                    ? 'bg-[#e6f9ed] text-[#15803d]'
                    : condition.status === 'Peringatan'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-rose-100 text-rose-700'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                {condition.status}
              </span>
            </div>

            <div className="py-2.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 text-[#334155] font-medium">
                <span className="w-7 h-7 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center">
                  <Waves className="w-4 h-4" />
                </span>
                <span>Volume Air</span>
              </div>
              <span className="font-bold text-[#0f2755]">
                {waterPercent}% (± {Math.round(latest.waterLevel)} cm)
              </span>
            </div>

            <div className="py-2.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 text-[#334155] font-medium">
                <span className="w-7 h-7 rounded-lg bg-rose-50 text-rose-500 flex items-center justify-center shrink-0">
                  <Thermometer className="w-4 h-4" />
                </span>
                <div>
                  <span className="block leading-tight">Suhu Udara</span>
                  <span className="text-[10.5px] font-semibold text-[#64748b]">Sensor Pendukung</span>
                </div>
              </div>
              <span className="font-bold text-[#0f2755] tabular-nums">{latest.roomTemp.toFixed(1)} °C</span>
            </div>

            <div className="py-2.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 text-[#334155] font-medium">
                <span className="w-7 h-7 rounded-lg bg-cyan-50 text-cyan-600 flex items-center justify-center shrink-0">
                  <Wind className="w-4 h-4" />
                </span>
                <div>
                  <span className="block leading-tight">Kelembaban Udara</span>
                  <span className="text-[10.5px] font-semibold text-[#64748b]">Sensor Pendukung</span>
                </div>
              </div>
              <span className="font-bold text-[#0f2755] tabular-nums">
                {Number(latest.airHumidity ?? 72).toFixed(1)} %
              </span>
            </div>

            <div className="py-2.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 text-[#334155] font-medium">
                <span className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <Clock className="w-4 h-4" />
                </span>
                <span>Uptime Sistem</span>
              </div>
              <span className="font-bold text-[#0f2755]">{formatUptime(uptimeSeconds)}</span>
            </div>
          </div>
        </div>

        {/* Card 2: Volume Air Tabung & Data Terbaru Sensor */}
        <div className="lg:col-span-4 dashboard-card rounded-[14px] p-4 sm:p-5 flex flex-col justify-between gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-4.5 h-4.5 text-[#1677ff]" />
              <h3 className="text-[15px] font-bold text-[#0f2755]">Volume Air &amp; Sensor</h3>
            </div>
            <button
              type="button"
              onClick={onRefresh}
              className="inline-flex items-center gap-1 text-[11.5px] text-[#5c7295] hover:text-[#1677ff] transition-colors"
              title="Muat ulang data sensor"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span className="tabular-nums">{formatTimeHMS(latest.recordedAt)}</span>
            </button>
          </div>

          {/* 3D Cylindrical Water Tank Visual */}
          <div className="rounded-xl bg-gradient-to-br from-[#f3f8ff] via-[#f8fbff] to-[#eef6ff] border border-[#dceafa] px-3 py-2.5 flex items-center justify-center">
            <WaterTankCylinder
              waterLevel={latest.waterLevel}
              isFilling={pumps.fillPump}
              isDraining={pumps.drainPump}
              compact
            />
          </div>

          {/* Quick Suhu & pH mini strip */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-xl bg-[#eef6ff] border border-[#d6e8ff] px-3 py-2 flex items-center gap-2.5 min-w-0">
              <WaterDropletIcon className="w-7 h-7 shrink-0" />
              <div className="min-w-0">
                <div className="text-[11px] font-semibold text-[#1d4ed8]">Suhu Air</div>
                <div className="text-[15px] font-extrabold text-[#0f2755] leading-tight whitespace-nowrap">
                  {latest.temperature.toFixed(1)} °C
                </div>
              </div>
            </div>

            <div className="rounded-xl bg-[#eefaf5] border border-[#d2f1e2] px-3 py-2 flex items-center gap-2.5 min-w-0">
              <PhDropletIcon className="w-7 h-7 shrink-0" />
              <div className="min-w-0">
                <div className="text-[11px] font-semibold text-[#0284c7]">pH Air</div>
                <div className="text-[15px] font-extrabold text-[#0f2755] leading-tight whitespace-nowrap">
                  {latest.ph.toFixed(1)}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Card 3: Riwayat Data */}
        <div className="lg:col-span-4 dashboard-card rounded-[14px] p-4 sm:p-5 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <Database className="w-4.5 h-4.5 text-[#1677ff]" />
              <h3 className="text-[15px] font-bold text-[#0f2755]">Riwayat Data</h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('riwayat-data')}
              className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#1677ff] hover:text-[#0d5bd3] transition-colors"
            >
              <span>Lihat Semua</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="overflow-x-auto flex-1 -mx-1 px-1">
            <table className="w-full text-[12px] sm:text-[12.5px] text-left whitespace-nowrap">
              <thead>
                <tr className="bg-[#f3f7fd] text-[#475569] border-y border-[#e2ebf7]">
                  <th className="py-1.5 px-2 font-semibold">Waktu</th>
                  <th className="py-1.5 px-2 font-semibold text-center">Suhu (°C)</th>
                  <th className="py-1.5 px-2 font-semibold text-center">pH</th>
                  <th className="py-1.5 px-2 font-semibold text-center">Tinggi Air (cm)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef3fa]">
                {(recentReadings.length > 0 ? recentReadings : history.slice(-5).reverse()).map((row, idx) => (
                  <tr key={row.id || idx} className="hover:bg-[#f8fbff] transition-colors">
                    <td className="py-1.5 px-2 font-medium text-[#334155] tabular-nums">
                      {formatTimeHMS(row.recordedAt)}
                    </td>
                    <td className="py-1.5 px-2 text-center font-semibold text-[#0f2755]">
                      {Number(row.temperature).toFixed(1)}
                    </td>
                    <td className="py-1.5 px-2 text-center font-semibold text-[#0f2755]">
                      {Number(row.ph).toFixed(1)}
                    </td>
                    <td className="py-1.5 px-2 text-center font-semibold text-[#0f2755]">
                      {Number(row.waterLevel).toFixed(1)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* ==================== FOOTER STATUS BANNER ==================== */}
      <div
        className={`rounded-xl px-4 py-3 border flex flex-wrap items-center justify-between gap-2 shadow-xs ${
          isNormal
            ? 'bg-[#edf5fe] border-[#d2e4fa] text-[#1e3a6d]'
            : 'bg-amber-50 border-amber-200 text-amber-900'
        }`}
      >
        <div className="flex items-center gap-2.5 text-[13px] font-medium">
          <span className="w-7 h-7 rounded-full bg-amber-100 text-amber-500 flex items-center justify-center shrink-0">
            <Lightbulb className="w-4 h-4" />
          </span>
          <span>{condition.message}</span>
        </div>
        {connection.simulationMode && (
          <span className="text-[11.5px] font-semibold text-amber-700 bg-amber-100/80 px-2.5 py-0.5 rounded-full">
            Data Simulasi Pengembangan (ESP32 belum terhubung)
          </span>
        )}
      </div>
    </div>
  );
}
