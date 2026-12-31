import React, { useState, useEffect } from 'react';
import {
  Settings,
  Mail,
  MessageSquare,
  Save,
  Send,
  Cpu,
  Bell,
  ShieldCheck,
  Cloud,
  CheckCircle2,
  FlaskConical,
} from 'lucide-react';
import { fbRestGet, fbRestPut, isJsonResponse } from '../services/firebase';

function MiniSwitch({ checked, onChange }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors duration-200 focus:outline-none ${
        checked ? 'bg-[#1677ff]' : 'bg-[#d5dfec]'
      }`}
    >
      <span
        className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform duration-200 mt-0.5 ${
          checked ? 'translate-x-[22px]' : 'translate-x-0.5'
        }`}
      />
    </button>
  );
}

export default function PengaturanPage({ showToast, onRefreshState }) {
  const [form, setForm] = useState({
    emailNotifications: true,
    whatsappNotifications: true,
    whatsappConfigured: true,
    tempMin: 24.0,
    tempMax: 32.0,
    phMin: 6.5,
    phMax: 8.0,
    waterLevelMin: 50.0,
    waterLevelMax: 85.0,
    deviceName: 'Smart Bioflok ESP32',
    firmwareVersion: 'v1.0.0',
    ipAddress: '192.168.1.100',
    lastDeviceUpdate: '',
    simulationMode: true,
    firebaseConfigured: true,
    firebaseConnected: false,
  });

  const [alerts, setAlerts] = useState([]);
  const [saving, setSaving] = useState(false);
  const [testingWa, setTestingWa] = useState(false);

  const loadData = async () => {
    try {
      const [sRes, aRes] = await Promise.all([
        fetch('/api/settings').catch(() => null),
        fetch('/api/alerts').catch(() => null),
      ]);
      if (sRes && isJsonResponse(sRes)) {
        const data = await sRes.json();
        setForm((prev) => ({ ...prev, ...data }));
        if (aRes && isJsonResponse(aRes)) {
          const aJson = await aRes.json();
          setAlerts(aJson.data || []);
        }
        return;
      }

      // Fallback langsung ke Firebase (mode Vercel)
      const [fbSettings, fbLatest] = await Promise.all([
        fbRestGet('bioflok/settings').catch(() => null),
        fbRestGet('bioflok/latest').catch(() => null),
      ]);
      setForm((prev) => ({
        ...prev,
        ...(fbSettings || {}),
        deviceName: fbLatest?.deviceName || fbSettings?.deviceName || prev.deviceName,
        firmwareVersion: fbLatest?.firmwareVersion || fbSettings?.firmwareVersion || prev.firmwareVersion,
        ipAddress: fbLatest?.ipAddress || fbSettings?.ipAddress || prev.ipAddress,
        lastDeviceUpdate: fbLatest?.recordedAt || prev.lastDeviceUpdate,
        simulationMode: fbLatest?.source !== 'esp32',
        firebaseConfigured: true,
        firebaseConnected: true,
      }));
    } catch {
      showToast('Gagal memuat pengaturan sistem.', 'error');
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    const payload = {
      emailNotifications: form.emailNotifications,
      whatsappNotifications: form.whatsappNotifications,
      tempMin: form.tempMin,
      tempMax: form.tempMax,
      phMin: form.phMin,
      phMax: form.phMax,
      waterLevelMin: form.waterLevelMin,
      waterLevelMax: form.waterLevelMax,
      simulationMode: form.simulationMode,
    };
    try {
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }).catch(() => null);

      if (res && isJsonResponse(res)) {
        const data = await res.json();
        showToast(data.message || 'Pengaturan berhasil disimpan.', 'success');
        onRefreshState();
        return;
      }

      // Simpan langsung ke Firebase (mode Vercel)
      await fbRestPut('bioflok/settings', payload);
      showToast('Pengaturan berhasil disimpan ke Firebase.', 'success');
      onRefreshState();
    } catch {
      showToast('Tidak dapat terhubung ke server maupun Firebase.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleTestWhatsApp = async () => {
    setTestingWa(true);
    try {
      const res = await fetch('/api/notifications/test-whatsapp', { method: 'POST' });
      const data = await res.json();
      if (res.ok && data.status === 'sent') {
        showToast('Notifikasi uji coba berhasil dikirim ke WhatsApp terdaftar.', 'success');
        loadData();
      } else {
        showToast(data.detail || 'Gagal mengirim notifikasi uji coba.', 'warning');
        loadData();
      }
    } catch {
      showToast('Gagal menghubungi layanan notifikasi.', 'error');
    } finally {
      setTestingWa(false);
    }
  };

  const formattedLastUpdate = form.lastDeviceUpdate
    ? new Date(form.lastDeviceUpdate).toLocaleString('id-ID', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '-';

  return (
    <div className="space-y-4 relative z-10">
      <form onSubmit={handleSave} className="dashboard-card rounded-[16px] p-4 sm:p-6 space-y-5 sm:space-y-6">
        {/* Header matching Image 1: 5. Halaman Pengaturan */}
        <div className="flex items-center gap-2.5 pb-3 border-b border-[#eaf1fa]">
          <span className="w-8 h-8 rounded-lg bg-blue-50 text-[#1677ff] flex items-center justify-center shrink-0">
            <Settings className="w-4.5 h-4.5" />
          </span>
          <div>
            <h2 className="text-[16px] sm:text-[17px] font-extrabold text-[#0f2755] leading-tight">
              Pengaturan Sistem
            </h2>
            <p className="text-[11.5px] sm:text-[12px] text-[#64748b]">
              Atur notifikasi peringatan, batas kualitas air, dan informasi perangkat ESP32
            </p>
          </div>
        </div>

        {/* 2-Column Layout strictly matching Image 1 (clean, zero secrets exposed) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* LEFT COLUMN: Pengaturan Notifikasi + Batas Alert */}
          <div className="lg:col-span-7 space-y-5">
            {/* Pengaturan Notifikasi (clean toggles matching Image 1) */}
            <div className="rounded-2xl bg-[#f7fbff] border border-[#dce9f8] p-4 sm:p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[14.5px] font-bold text-[#0f2755]">
                  <Bell className="w-4 h-4 text-[#1677ff]" />
                  <h3>Pengaturan Notifikasi</h3>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Terenkripsi di Server
                </span>
              </div>

              {/* Notifikasi Email */}
              <div className="flex items-center justify-between gap-3 py-2.5 border-b border-[#e4effb]">
                <div className="flex items-center gap-3">
                  <span className="w-8 h-8 rounded-lg bg-blue-100 text-[#1677ff] flex items-center justify-center shrink-0">
                    <Mail className="w-4 h-4" />
                  </span>
                  <div>
                    <div className="text-[13.5px] font-semibold text-[#1e3a6d]">
                      Notifikasi Email
                    </div>
                    <div className="text-[11.5px] text-[#64748b]">
                      Kirim laporan peringatan kualitas air ke email admin terdaftar
                    </div>
                  </div>
                </div>
                <MiniSwitch
                  checked={form.emailNotifications}
                  onChange={(val) => setForm({ ...form, emailNotifications: val })}
                />
              </div>

              {/* Notifikasi WhatsApp */}
              <div className="flex items-center justify-between gap-3 py-1">
                <div className="flex items-center gap-3">
                  <span className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                    <MessageSquare className="w-4 h-4" />
                  </span>
                  <div>
                    <div className="text-[13.5px] font-semibold text-[#1e3a6d]">
                      Notifikasi WhatsApp
                    </div>
                    <div className="text-[11.5px] text-[#64748b]">
                      Peringatan otomatis saat parameter air melewati batas (hanya informasi, tidak mengontrol pompa)
                    </div>
                  </div>
                </div>
                <MiniSwitch
                  checked={form.whatsappNotifications}
                  onChange={(val) => setForm({ ...form, whatsappNotifications: val })}
                />
              </div>

              {form.whatsappNotifications && (
                <div className="pt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[#e4effb]">
                  <span className="text-[12px] text-[#5c7295]">
                    Status Gateway:{' '}
                    <strong className="text-emerald-600">
                      {form.whatsappConfigured ? 'Aktif & Terkonfigurasi' : 'Menunggu Konfigurasi Server'}
                    </strong>
                  </span>
                  <button
                    type="button"
                    onClick={handleTestWhatsApp}
                    disabled={testingWa}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[12px] font-semibold transition-colors disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{testingWa ? 'Mengirim...' : 'Tes Notifikasi'}</span>
                  </button>
                </div>
              )}
            </div>

            {/* Batas Alert matching Image 1 */}
            <div className="rounded-2xl bg-[#f7fbff] border border-[#dce9f8] p-4 sm:p-5 space-y-3.5">
              <h3 className="text-[14.5px] font-bold text-[#0f2755]">Batas Alert</h3>

              {/* Suhu */}
              <div className="grid grid-cols-1 sm:grid-cols-12 items-center gap-2.5">
                <label className="sm:col-span-3 text-[13px] font-semibold text-[#334155]">
                  Suhu (°C):
                </label>
                <div className="sm:col-span-9 grid grid-cols-2 gap-2.5">
                  <div className="flex items-center rounded-xl border border-[#d4e3f6] bg-white px-3 py-1.5 text-[13px]">
                    <span className="text-[#64748b] mr-2">&lt;</span>
                    <input
                      type="number"
                      step="0.5"
                      value={form.tempMin}
                      onChange={(e) => setForm({ ...form, tempMin: Number(e.target.value) })}
                      className="w-full font-semibold text-[#0f2755] focus:outline-none"
                    />
                    <span className="text-[#64748b] ml-1">°C</span>
                  </div>
                  <div className="flex items-center rounded-xl border border-[#d4e3f6] bg-white px-3 py-1.5 text-[13px]">
                    <span className="text-[#64748b] mr-2">&gt;</span>
                    <input
                      type="number"
                      step="0.5"
                      value={form.tempMax}
                      onChange={(e) => setForm({ ...form, tempMax: Number(e.target.value) })}
                      className="w-full font-semibold text-[#0f2755] focus:outline-none"
                    />
                    <span className="text-[#64748b] ml-1">°C</span>
                  </div>
                </div>
              </div>

              {/* pH */}
              <div className="grid grid-cols-1 sm:grid-cols-12 items-center gap-2.5">
                <label className="sm:col-span-3 text-[13px] font-semibold text-[#334155]">
                  pH:
                </label>
                <div className="sm:col-span-9 grid grid-cols-2 gap-2.5">
                  <div className="flex items-center rounded-xl border border-[#d4e3f6] bg-white px-3 py-1.5 text-[13px]">
                    <span className="text-[#64748b] mr-2">&lt;</span>
                    <input
                      type="number"
                      step="0.1"
                      value={form.phMin}
                      onChange={(e) => setForm({ ...form, phMin: Number(e.target.value) })}
                      className="w-full font-semibold text-[#0f2755] focus:outline-none"
                    />
                  </div>
                  <div className="flex items-center rounded-xl border border-[#d4e3f6] bg-white px-3 py-1.5 text-[13px]">
                    <span className="text-[#64748b] mr-2">&gt;</span>
                    <input
                      type="number"
                      step="0.1"
                      value={form.phMax}
                      onChange={(e) => setForm({ ...form, phMax: Number(e.target.value) })}
                      className="w-full font-semibold text-[#0f2755] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Ketinggian Air (HC-SR04) */}
              <div className="grid grid-cols-1 sm:grid-cols-12 items-center gap-2.5">
                <label className="sm:col-span-3 text-[13px] font-semibold text-[#334155]">
                  Tinggi Air (cm):
                </label>
                <div className="sm:col-span-9 grid grid-cols-2 gap-2.5">
                  <div className="flex items-center rounded-xl border border-[#d4e3f6] bg-white px-3 py-1.5 text-[13px]">
                    <span className="text-[#64748b] mr-2">&lt;</span>
                    <input
                      type="number"
                      step="1"
                      value={form.waterLevelMin}
                      onChange={(e) => setForm({ ...form, waterLevelMin: Number(e.target.value) })}
                      className="w-full font-semibold text-[#0f2755] focus:outline-none"
                    />
                    <span className="text-[#64748b] ml-1">cm</span>
                  </div>
                  <div className="flex items-center rounded-xl border border-[#d4e3f6] bg-white px-3 py-1.5 text-[13px]">
                    <span className="text-[#64748b] mr-2">&gt;</span>
                    <input
                      type="number"
                      step="1"
                      value={form.waterLevelMax}
                      onChange={(e) => setForm({ ...form, waterLevelMax: Number(e.target.value) })}
                      className="w-full font-semibold text-[#0f2755] focus:outline-none"
                    />
                    <span className="text-[#64748b] ml-1">cm</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Informasi Perangkat + Status Layanan Cloud + Mode Simulasi + Simpan */}
          <div className="lg:col-span-5 flex flex-col justify-between space-y-5">
            <div className="space-y-4">
              {/* Informasi Perangkat ESP32 matching Image 1 */}
              <div className="rounded-2xl bg-[#f3f8fe] border border-[#d8e7fa] p-5 space-y-3.5">
                <div className="flex items-center gap-2 text-[14.5px] font-bold text-[#0f2755] pb-2 border-b border-[#ddeafa]">
                  <Cpu className="w-4.5 h-4.5 text-[#1677ff]" />
                  <h3>Informasi Perangkat</h3>
                </div>

                <div className="space-y-2.5 text-[13px]">
                  <div className="flex flex-col sm:grid sm:grid-cols-12 sm:items-center gap-0.5">
                    <span className="sm:col-span-5 text-[#5c7295] font-medium">Nama Perangkat</span>
                    <span className="sm:col-span-7 font-bold text-[#0f2755] break-words">
                      <span className="hidden sm:inline">: </span>{form.deviceName}
                    </span>
                  </div>
                  <div className="flex flex-col sm:grid sm:grid-cols-12 sm:items-center gap-0.5">
                    <span className="sm:col-span-5 text-[#5c7295] font-medium">Versi Firmware</span>
                    <span className="sm:col-span-7 font-bold text-[#0f2755]">
                      <span className="hidden sm:inline">: </span>{form.firmwareVersion}
                    </span>
                  </div>
                  <div className="flex flex-col sm:grid sm:grid-cols-12 sm:items-center gap-0.5">
                    <span className="sm:col-span-5 text-[#5c7295] font-medium">IP Address</span>
                    <span className="sm:col-span-7 font-bold text-[#0f2755] tabular-nums">
                      <span className="hidden sm:inline">: </span>{form.ipAddress}
                    </span>
                  </div>
                  <div className="flex flex-col sm:grid sm:grid-cols-12 sm:items-center gap-0.5">
                    <span className="sm:col-span-5 text-[#5c7295] font-medium">Terakhir Update</span>
                    <span className="sm:col-span-7 font-bold text-[#0f2755] tabular-nums">
                      <span className="hidden sm:inline">: </span>{formattedLastUpdate}
                    </span>
                  </div>
                </div>
              </div>

              {/* Clean Cloud & Security Status Card (replaces sensitive credential inputs) */}
              <div className="rounded-2xl bg-[#f4faf7] border border-[#cdebd9] p-4 space-y-2.5">
                <div className="flex items-center gap-2 text-[13.5px] font-bold text-[#0f2755]">
                  <Cloud className="w-4 h-4 text-emerald-600" />
                  <h3>Status Sinkronisasi &amp; Keamanan</h3>
                </div>
                <div className="space-y-2 text-[12.5px]">
                  <div className="flex items-center justify-between">
                    <span className="text-[#475569]">Cloud Realtime Sync</span>
                    <span className="inline-flex items-center gap-1 font-bold text-emerald-600">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {form.firebaseConfigured ? 'Terhubung' : 'Lokal'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#475569]">Kredensial API &amp; Database</span>
                    <span className="inline-flex items-center gap-1 font-bold text-[#1677ff]">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      Terlindungi (Server-Side)
                    </span>
                  </div>
                </div>
              </div>

              {/* Development Simulation Toggle */}
              <div className="rounded-2xl bg-amber-50/70 border border-amber-200 p-4 flex items-center justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <FlaskConical className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-[13px] font-bold text-amber-900">
                      Mode Simulasi (Pengembangan)
                    </div>
                    <p className="text-[11.5px] text-amber-800/90 mt-0.5">
                      Otomatis nonaktif saat perangkat ESP32 mengirim data real-time.
                    </p>
                  </div>
                </div>
                <MiniSwitch
                  checked={form.simulationMode}
                  onChange={(val) => setForm({ ...form, simulationMode: val })}
                />
              </div>
            </div>

            {/* Save Button bottom-right matching Image 1 */}
            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={saving}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-[#1677ff] hover:bg-[#0d63e5] disabled:opacity-50 text-white text-[13.5px] font-bold shadow-md transition-colors"
              >
                <Save className="w-4 h-4" />
                <span>{saving ? 'Menyimpan...' : 'Simpan Pengaturan'}</span>
              </button>
            </div>
          </div>
        </div>
      </form>

      {/* Recent Alert Logs */}
      {alerts.length > 0 && (
        <div className="dashboard-card rounded-[16px] p-5 space-y-3">
          <div className="flex items-center gap-2 text-[14.5px] font-bold text-[#0f2755]">
            <CheckCircle2 className="w-4.5 h-4.5 text-emerald-600" />
            <h3>Riwayat Notifikasi Peringatan Terbaru</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-[12px] sm:text-[12.5px] text-left whitespace-nowrap">
              <thead>
                <tr className="bg-[#f3f7fd] text-[#475569] border-y border-[#e2ebf7]">
                  <th className="py-2 px-3 font-semibold">Waktu</th>
                  <th className="py-2 px-3 font-semibold">Parameter</th>
                  <th className="py-2 px-3 font-semibold">Nilai</th>
                  <th className="py-2 px-3 font-semibold">Kondisi</th>
                  <th className="py-2 px-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef3fa]">
                {alerts.slice(0, 8).map((a) => (
                  <tr key={a.id} className="hover:bg-[#f8fbff]">
                    <td className="py-2 px-3 tabular-nums text-[#334155]">
                      {new Date(a.created_at).toLocaleString('id-ID')}
                    </td>
                    <td className="py-2 px-3 font-semibold text-[#0f2755]">{a.parameter}</td>
                    <td className="py-2 px-3 font-bold text-[#1677ff]">{a.value}</td>
                    <td className="py-2 px-3 text-[#475569]">{a.condition_text}</td>
                    <td className="py-2 px-3">
                      <span className="inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        {a.status === 'sent' ? 'Terkirim' : a.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
