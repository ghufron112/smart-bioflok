import React, { useState, useEffect } from 'react';
import {
  Home,
  Activity,
  CloudRain,
  ClipboardList,
  Settings,
  Info,
  Calendar,
  Clock,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { BioflokLogo, SidebarWaves } from './Icons';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: Home },
  { id: 'monitoring', label: 'Monitoring', icon: Activity },
  { id: 'kontrol-pompa', label: 'Kontrol Pompa', icon: CloudRain },
  { id: 'riwayat-data', label: 'Riwayat Data', icon: ClipboardList },
  { id: 'pengaturan', label: 'Pengaturan', icon: Settings },
  { id: 'tentang', label: 'Tentang', icon: Info },
];

export default function Sidebar({ activePage, onNavigate, connection, isOpen, onClose }) {
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  const dateStr = now.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  const timeStr =
    now
      .toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      })
      .replace(/\./g, ':') + ' WIB';

  const isOnline = connection?.online ?? true;

  return (
    <>
      {/* Mobile & Tablet backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/50 backdrop-blur-sm lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`sidebar-navy fixed inset-y-0 left-0 z-40 w-[248px] sm:w-[240px] lg:w-[228px] flex flex-col text-white overflow-hidden shadow-2xl lg:shadow-none transition-transform duration-200 ease-out ${
          isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Mobile close button */}
        <button
          type="button"
          onClick={onClose}
          className="lg:hidden absolute top-3 right-3 p-1.5 rounded-lg text-blue-200 hover:bg-white/10"
          aria-label="Tutup menu"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Top Brand Logo Area */}
        <div className="pt-6 pb-5 px-4 flex flex-col items-center text-center">
          <BioflokLogo className="w-[62px] h-[62px] mb-2.5 drop-shadow-md" />
          <h1 className="text-[17px] font-bold tracking-tight text-white leading-tight">
            Smart Bioflok
          </h1>
          <span className="text-[12px] font-medium text-blue-200/90 mt-0.5">IoT</span>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-2.5 space-y-1.5 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onNavigate(item.id);
                  onClose();
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13.5px] font-medium transition-all duration-150 ${
                  isActive
                    ? 'sidebar-item-active text-white font-semibold'
                    : 'text-[#c8d8f2] hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className={`w-[18px] h-[18px] shrink-0 ${isActive ? 'text-white' : 'text-[#a9c2e8]'}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Bottom Status Card & Live Clock */}
        <div className="relative z-10 px-3 pt-3 pb-6 space-y-3 mt-auto">
          <div className="rounded-xl bg-white/[0.08] border border-white/[0.08] px-3 py-2.5 flex items-center gap-2.5 backdrop-blur-sm">
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                isOnline ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'
              }`}
            >
              {isOnline ? <Wifi className="w-4 h-4" /> : <WifiOff className="w-4 h-4" />}
            </div>
            <div className="min-w-0">
              <div className="text-[11px] text-blue-200/80 leading-tight">Status Sistem</div>
              <div
                className={`text-[13.5px] font-bold leading-tight mt-0.5 ${
                  isOnline ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {isOnline ? 'Online' : 'Offline'}
              </div>
            </div>
          </div>

          <div className="px-1.5 space-y-1.5 text-[11.5px] text-blue-200/85">
            <div className="flex items-center gap-2">
              <Calendar className="w-3.5 h-3.5 text-blue-300/80 shrink-0" />
              <span>{dateStr}</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="w-3.5 h-3.5 text-blue-300/80 shrink-0" />
              <span className="tabular-nums">{timeStr}</span>
            </div>
          </div>
        </div>

        {/* Subtle Navy Water Wave Decoration */}
        <SidebarWaves />
      </aside>
    </>
  );
}
