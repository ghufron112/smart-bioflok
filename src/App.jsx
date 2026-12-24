import React, { useState } from 'react';
import { CheckCircle2, AlertTriangle, Info, XCircle } from 'lucide-react';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import { DecorativeCornerFish } from './components/Icons';
import { useBioflokData } from './hooks/useBioflokData';

import DashboardPage from './pages/DashboardPage';
import MonitoringPage from './pages/MonitoringPage';
import KontrolPompaPage from './pages/KontrolPompaPage';
import RiwayatDataPage from './pages/RiwayatDataPage';
import PengaturanPage from './pages/PengaturanPage';
import TentangPage from './pages/TentangPage';

export default function App() {
  const [activePage, setActivePage] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const {
    state,
    history,
    range,
    setRange,
    togglePump,
    loadingPump,
    toast,
    showToast,
    refreshState,
    refreshHistory,
  } = useBioflokData();

  const renderPage = () => {
    switch (activePage) {
      case 'monitoring':
        return (
          <MonitoringPage
            state={state}
            history={history}
            range={range}
            onRangeChange={setRange}
          />
        );
      case 'kontrol-pompa':
        return (
          <KontrolPompaPage
            state={state}
            onTogglePump={togglePump}
            loadingPump={loadingPump}
          />
        );
      case 'riwayat-data':
        return <RiwayatDataPage showToast={showToast} />;
      case 'pengaturan':
        return <PengaturanPage showToast={showToast} onRefreshState={refreshState} />;
      case 'tentang':
        return <TentangPage />;
      case 'dashboard':
      default:
        return (
          <DashboardPage
            state={state}
            history={history}
            range={range}
            onRangeChange={setRange}
            onTogglePump={togglePump}
            loadingPump={loadingPump}
            onNavigate={setActivePage}
            onRefresh={() => {
              refreshState();
              refreshHistory(range);
            }}
          />
        );
    }
  };

  return (
    <div className="min-h-screen min-h-[100dvh] flex bg-gradient-to-b from-[#edf3fc] via-[#f4f8fe] to-[#e9f2fc] text-[#0f2755] relative overflow-x-clip">
      {/* Responsive Left Navy Sidebar (Drawer on mobile/tablet, sticky on desktop) */}
      <Sidebar
        activePage={activePage}
        onNavigate={setActivePage}
        connection={state.connection}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      {/* Right Main Area */}
      <div className="flex-1 flex flex-col min-w-0 w-full relative lg:pl-[228px]">
        <Header
          connection={state.connection}
          onToggleSidebar={() => setSidebarOpen((v) => !v)}
          onNavigate={setActivePage}
        />

        <main className="flex-1 p-3 sm:p-5 lg:p-6 max-w-[1440px] w-full mx-auto pb-8 sm:pb-10">
          {renderPage()}
        </main>

        {/* Subtle decorative water waves & fish at bottom right matching Image 2 */}
        <DecorativeCornerFish />
      </div>

      {/* Toast Notification Banner */}
      {toast && (
        <div
          key={toast.id}
          className={`fixed bottom-4 left-4 right-4 sm:left-auto sm:right-5 sm:bottom-5 z-50 sm:max-w-md rounded-xl px-4 py-3 shadow-xl border flex items-center gap-2.5 text-[13px] font-semibold animate-bounce-once ${
            toast.type === 'error'
              ? 'bg-rose-600 text-white border-rose-500'
              : toast.type === 'warning'
                ? 'bg-amber-500 text-white border-amber-400'
                : toast.type === 'success'
                  ? 'bg-emerald-600 text-white border-emerald-500'
                  : 'bg-[#0f2755] text-white border-blue-900'
          }`}
        >
          {toast.type === 'error' && <XCircle className="w-4.5 h-4.5 shrink-0" />}
          {toast.type === 'warning' && <AlertTriangle className="w-4.5 h-4.5 shrink-0" />}
          {toast.type === 'success' && <CheckCircle2 className="w-4.5 h-4.5 shrink-0" />}
          {toast.type === 'info' && <Info className="w-4.5 h-4.5 shrink-0" />}
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
