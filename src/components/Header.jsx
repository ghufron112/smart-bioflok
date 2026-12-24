import React, { useState, useEffect, useRef } from 'react';
import { Menu, User, ChevronDown, FlaskConical, Cpu } from 'lucide-react';

export default function Header({ connection, onToggleSidebar, onNavigate }) {
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef(null);
  const isOnline = connection?.online ?? true;
  const isSim = connection?.simulationMode ?? false;

  useEffect(() => {
    if (!profileOpen) return;
    const handleOutsideClick = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('touchstart', handleOutsideClick);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('touchstart', handleOutsideClick);
    };
  }, [profileOpen]);

  return (
    <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-[#dde7f5] px-3 sm:px-5 lg:px-6 py-2.5 sm:py-3 flex items-center justify-between gap-2 sm:gap-3">
      {/* Left: Hamburger (mobile/tablet) + App Title */}
      <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0">
        <button
          type="button"
          onClick={onToggleSidebar}
          className="lg:hidden w-9 h-9 rounded-lg border border-[#dbe4f0] bg-white hover:bg-[#f4f8ff] active:bg-[#e8f1ff] flex items-center justify-center text-[#1e3a6d] transition-colors shrink-0 shadow-xs"
          aria-label="Toggle sidebar"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="min-w-0">
          <h2 className="text-[15px] sm:text-[18px] lg:text-[20px] font-extrabold text-[#0f2755] leading-tight truncate">
            Smart Bioflok IoT
          </h2>
          <p className="text-[11px] sm:text-[12.5px] text-[#5e7394] leading-tight truncate">
            Monitoring &amp; Kontrol Sistem Budidaya Ikan
          </p>
        </div>
      </div>

      {/* Right: Simulation Indicator (only when in dev sim mode) + Connection Pill + Admin */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {isSim ? (
          <button
            type="button"
            onClick={() => onNavigate('pengaturan')}
            title="Hardware ESP32 belum terhubung — menampilkan data simulasi pengembangan. Klik untuk konfigurasi."
            className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-[12px] font-semibold hover:bg-amber-100 transition-colors"
          >
            <FlaskConical className="w-3.5 h-3.5" />
            <span>Mode Simulasi</span>
          </button>
        ) : (
          <span className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-[12px] font-semibold">
            <Cpu className="w-3.5 h-3.5" />
            <span>ESP32 Live</span>
          </span>
        )}

        {/* Connection Pill Badge matching reference */}
        <div
          className={`inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-full text-[11.5px] sm:text-[12.5px] font-semibold border ${
            isOnline
              ? 'bg-[#e6f9ed] text-[#15803d] border-[#c4f0d4]'
              : 'bg-rose-50 text-rose-700 border-rose-200'
          }`}
        >
          <span
            className={`w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full shrink-0 ${
              isOnline ? 'bg-[#22c55e] animate-pulse' : 'bg-rose-500'
            }`}
          />
          <span className="hidden sm:inline">{isOnline ? 'Terhubung' : 'Terputus'}</span>
          <span className="sm:hidden">{isOnline ? 'Online' : 'Offline'}</span>
        </div>

        <div className="h-6 w-px bg-[#e2eaf5] hidden sm:block" />

        {/* Admin Profile Dropdown */}
        <div className="relative" ref={profileRef}>
          <button
            type="button"
            onClick={() => setProfileOpen((v) => !v)}
            className="flex items-center gap-1.5 sm:gap-2 pl-1 sm:pl-1.5 pr-2 sm:pr-2.5 py-1 rounded-full bg-[#f1f6fd] hover:bg-[#e5effc] border border-[#dce8f8] transition-colors"
            aria-label="Menu profil"
          >
            <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#2b7fff] to-[#1252c8] flex items-center justify-center text-white shadow-xs">
              <User className="w-4 h-4" />
            </div>
            <span className="text-[13px] font-semibold text-[#163266] hidden sm:inline">Admin</span>
            <ChevronDown className="w-3.5 h-3.5 text-[#5c7295]" />
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-52 rounded-xl bg-white border border-[#dce7f6] shadow-lg py-2 z-50 text-[13px]">
              <div className="px-3.5 py-2 border-b border-[#edf3fb]">
                <div className="font-bold text-[#0f2755]">Administrator</div>
                <div className="text-[11.5px] text-[#64748b]">Operator Smart Bioflok</div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  onNavigate('pengaturan');
                }}
                className="w-full text-left px-3.5 py-2 hover:bg-[#f2f7ff] text-[#1e3a6d] font-medium"
              >
                Pengaturan Sistem
              </button>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  onNavigate('tentang');
                }}
                className="w-full text-left px-3.5 py-2 hover:bg-[#f2f7ff] text-[#1e3a6d] font-medium"
              >
                Tentang Aplikasi
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
