import React from 'react';
import { ShieldCheck, Info, Settings2, Cpu } from 'lucide-react';
import { DrainPumpIcon, FillPumpIcon } from '../components/Icons';
import PumpToggle from '../components/PumpToggle';
import { WaterTankCylinder } from '../components/WaterTankGauge';
import { formatTimeHM } from '../hooks/useBioflokData';

export default function KontrolPompaPage({ state, onTogglePump, loadingPump }) {
  const { pumps, connection, latest } = state;

  return (
    <div className="space-y-4 relative z-10">
      <div className="dashboard-card rounded-[16px] p-4 sm:p-6 space-y-5">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#eaf1fa]">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-blue-50 text-[#1677ff] flex items-center justify-center shrink-0">
              <Settings2 className="w-4.5 h-4.5" />
            </span>
            <div>
              <h2 className="text-[16px] sm:text-[17px] font-extrabold text-[#0f2755] leading-tight">
                Kontrol Pompa
              </h2>
              <p className="text-[11.5px] sm:text-[12px] text-[#64748b]">
                Mengatur pompa pengurasan dan pengisian secara manual dengan pengaman interlock
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-50 border border-blue-200 text-[#1677ff] text-[11.5px] sm:text-[12px] font-semibold">
            <Cpu className="w-3.5 h-3.5 shrink-0" />
            <span>Mode Kontrol: MANUAL (ESP32 Relay)</span>
          </div>
        </div>

        {/* 3-Column Layout exactly matching Image 1: Pompa Pengurasan | Pompa Pengisian | Informasi Tambahan */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
          {/* A. Pompa Pengurasan */}
          <div className="pump-subcard rounded-2xl p-5 sm:p-6 flex flex-col items-center justify-between text-center min-h-[250px] sm:min-h-[290px]">
            <div className="flex flex-col items-center">
              <DrainPumpIcon active={pumps.drainPump} className="w-20 h-16 mb-3" />
              <h3 className="text-[17px] font-extrabold text-[#0f2755]">Pompa Pengurasan</h3>
              <p className="text-[13px] text-[#5c7295] mt-1">Menguras air kolam</p>
            </div>

            <div className="my-6">
              <PumpToggle
                size="lg"
                active={pumps.drainPump}
                disabled={loadingPump}
                onToggle={(next) => onTogglePump('drain', next)}
              />
            </div>

            <div className="w-full rounded-xl bg-white/80 border border-[#dce8f8] px-4 py-2.5 flex items-center justify-center gap-2 text-[13px]">
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  pumps.drainPump ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
                }`}
              />
              <div className="text-left">
                <span className="text-[#64748b] font-medium">Status: </span>
                <span
                  className={`font-bold ${
                    pumps.drainPump ? 'text-emerald-600' : 'text-[#334155]'
                  }`}
                >
                  {pumps.drainPump
                    ? `Sedang bekerja (sejak ${formatTimeHM(pumps.drainStartedAt)})`
                    : 'Siap digunakan'}
                </span>
              </div>
            </div>
          </div>

          {/* B. Pompa Pengisian */}
          <div className="pump-subcard rounded-2xl p-5 sm:p-6 flex flex-col items-center justify-between text-center min-h-[250px] sm:min-h-[290px]">
            <div className="flex flex-col items-center">
              <FillPumpIcon active={pumps.fillPump} className="w-20 h-16 mb-3" />
              <h3 className="text-[17px] font-extrabold text-[#0f2755]">Pompa Pengisian</h3>
              <p className="text-[13px] text-[#5c7295] mt-1">Mengisi air kolam</p>
            </div>

            <div className="my-6">
              <PumpToggle
                size="lg"
                active={pumps.fillPump}
                disabled={loadingPump}
                onToggle={(next) => onTogglePump('fill', next)}
              />
            </div>

            <div className="w-full rounded-xl bg-white/80 border border-[#dce8f8] px-4 py-2.5 flex items-center justify-center gap-2 text-[13px]">
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  pumps.fillPump ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
                }`}
              />
              <div className="text-left">
                <span className="text-[#64748b] font-medium">Status: </span>
                <span
                  className={`font-bold ${
                    pumps.fillPump ? 'text-emerald-600' : 'text-[#334155]'
                  }`}
                >
                  {pumps.fillPump
                    ? `Sedang bekerja (sejak ${formatTimeHM(pumps.fillStartedAt)})`
                    : 'Siap digunakan'}
                </span>
              </div>
            </div>
          </div>

          {/* C. Informasi Tambahan (Interlock + Tips) matching Image 1 */}
          <div className="md:col-span-2 xl:col-span-1 rounded-2xl bg-[#f0f6fe] border border-[#d6e6fa] p-5 sm:p-6 flex flex-col justify-between space-y-5">
            <div className="space-y-4">
              <h3 className="text-[16px] font-extrabold text-[#0f2755] pb-2 border-b border-[#dbe9fa]">
                Volume Air &amp; Informasi
              </h3>

              {/* Live 3D Cylindrical Water Tank */}
              <div className="rounded-xl bg-white border border-[#d6e6fa] p-3.5 flex items-center justify-center shadow-xs">
                <WaterTankCylinder
                  waterLevel={latest?.waterLevel ?? 70}
                  isFilling={pumps.fillPump}
                  isDraining={pumps.drainPump}
                  compact
                />
              </div>

              {/* Interlock Aktif box */}
              <div className="rounded-xl bg-white border border-[#d4ecde] p-4 flex items-start gap-3 shadow-xs">
                <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0 mt-0.5">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[14px] font-extrabold text-[#0f2755]">Interlock Aktif</div>
                  <p className="text-[12.5px] text-[#475569] mt-0.5 leading-relaxed">
                    Kedua pompa tidak bisa aktif bersamaan. Matikan pompa yang sedang menyala terlebih dahulu sebelum menyalakan pompa lainnya.
                  </p>
                </div>
              </div>

              {/* Tips box */}
              <div className="rounded-xl bg-white/80 border border-[#dce9fa] p-4 flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-blue-100 text-[#1677ff] flex items-center justify-center shrink-0 mt-0.5">
                  <Info className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-[13.5px] font-bold text-[#1677ff]">Tips:</div>
                  <p className="text-[12.5px] text-[#475569] mt-0.5 leading-relaxed">
                    Pastikan ketinggian air sesuai sebelum mengaktifkan pompa. Pengendalian pompa bersifat <strong>100% manual</strong> oleh operator.
                  </p>
                </div>
              </div>
            </div>

            <div className="text-[12px] text-[#5c7295] bg-white/60 rounded-lg px-3 py-2 border border-[#dce9fa]">
              Sinkronisasi ESP32:{' '}
              <strong className={connection?.esp32Connected ? 'text-emerald-600' : 'text-amber-700'}>
                {connection?.esp32Connected
                  ? 'Terhubung langsung ke ESP32'
                  : 'Menunggu ESP32 (perintah tersimpan di server)'}
              </strong>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
