import React, { useState, useEffect, useCallback } from 'react';
import { ClipboardList, Calendar, FileDown, RefreshCw } from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { CombinedSensorChart, SingleSensorChart } from '../components/SensorCharts';
import { formatTimeHMS } from '../hooks/useBioflokData';
import { fbRestGet, isJsonResponse, normalizeFirebaseReading } from '../services/firebase';

function getTodayDateInput() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function RiwayatDataPage({ showToast }) {
  const today = getTodayDateInput();
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(today);
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(false);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/history?startDate=${encodeURIComponent(startDate)}&endDate=${encodeURIComponent(endDate)}&limit=300`
      );
      if (isJsonResponse(res)) {
        const json = await res.json();
        setRecords(json.data || []);
        return;
      }

      // Fallback langsung ke Firebase Realtime Database (saat dibuka via Vercel)
      const fbRaw = await fbRestGet('bioflok/history', 'orderBy="$key"&limitToLast=300');
      const list = [];
      if (fbRaw && typeof fbRaw === 'object') {
        Object.entries(fbRaw).forEach(([key, val]) => {
          const item = normalizeFirebaseReading(val, key);
          if (item) list.push(item);
        });
      }
      setRecords(list);
    } catch {
      showToast('Gagal memuat riwayat data sensor.', 'error');
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate, showToast]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const handleExportPdf = () => {
    try {
      const doc = new jsPDF();
      doc.setFontSize(16);
      doc.setTextColor(15, 39, 85);
      doc.text('Smart Bioflok IoT - Laporan Riwayat Data Sensor', 14, 18);

      doc.setFontSize(10);
      doc.setTextColor(80, 98, 125);
      doc.text(`Periode: ${startDate} s/d ${endDate} | Total Data: ${records.length} pembacaan`, 14, 25);
      doc.text(`Dicetak pada: ${new Date().toLocaleString('id-ID')}`, 14, 31);

      const tableRows = [...records]
        .reverse()
        .slice(0, 150)
        .map((r, idx) => [
          idx + 1,
          new Date(r.recordedAt).toLocaleString('id-ID'),
          `${Number(r.temperature).toFixed(1)} °C`,
          Number(r.ph).toFixed(1),
          `${Number(r.waterLevel).toFixed(1)} cm`,
          `${Number(r.roomTemp ?? 30).toFixed(1)} °C / ${Number(r.airHumidity ?? 72).toFixed(0)}%`,
          r.source === 'esp32' ? 'ESP32' : 'Simulasi',
        ]);

      autoTable(doc, {
        startY: 36,
        head: [['No', 'Waktu Pengambilan', 'Suhu Air', 'pH Air', 'Tinggi Air', 'Udara (°C / %)', 'Sumber']],
        body: tableRows,
        theme: 'grid',
        headStyles: { fillColor: [22, 119, 255], textColor: 255, fontStyle: 'bold' },
        styles: { fontSize: 9, cellPadding: 2.5 },
        alternateRowStyles: { fillColor: [243, 248, 254] },
      });

      doc.save(`Riwayat-Sensor-SmartBioflok-${startDate}_${endDate}.pdf`);
      showToast('Laporan PDF berhasil diunduh.', 'success');
    } catch {
      showToast('Gagal mengekspor PDF.', 'error');
    }
  };

  const displayTable = [...records].reverse();

  return (
    <div className="space-y-4 relative z-10">
      {/* Main Container matching Image 1: 4. Halaman Riwayat Data */}
      <div className="dashboard-card rounded-[16px] p-4 sm:p-6 space-y-5">
        {/* Top bar: Title + Date Range Filter + Export PDF button */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#eaf1fa]">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-blue-50 text-[#1677ff] flex items-center justify-center shrink-0">
              <ClipboardList className="w-4.5 h-4.5" />
            </span>
            <div>
              <h2 className="text-[16px] sm:text-[17px] font-extrabold text-[#0f2755] leading-tight">
                Riwayat Data Sensor
              </h2>
              <p className="text-[11.5px] sm:text-[12px] text-[#64748b]">
                Melihat data historis pembacaan sensor dalam grafik dan tabel terstruktur
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            {/* Date range picker */}
            <div className="flex flex-wrap sm:flex-nowrap items-center gap-1.5 sm:gap-2 bg-[#f3f7fd] border border-[#d6e4f6] rounded-xl px-2.5 sm:px-3 py-1.5 text-[12px] sm:text-[12.5px] flex-1 sm:flex-none min-w-0">
              <Calendar className="w-4 h-4 text-[#1677ff] shrink-0 hidden sm:block" />
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="bg-transparent text-[#0f2755] font-semibold focus:outline-none min-w-0 flex-1 sm:flex-none"
                aria-label="Tanggal mulai"
              />
              <span className="text-[#64748b] shrink-0">-</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="bg-transparent text-[#0f2755] font-semibold focus:outline-none min-w-0 flex-1 sm:flex-none"
                aria-label="Tanggal akhir"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <button
                type="button"
                onClick={loadHistory}
                className="p-2 rounded-xl border border-[#d6e4f6] bg-white hover:bg-[#f3f7fd] text-[#1e3a6d] transition-colors shrink-0"
                title="Muat ulang data"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              </button>

              <button
                type="button"
                onClick={handleExportPdf}
                disabled={records.length === 0}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#1677ff] hover:bg-[#0d63e5] disabled:opacity-50 text-white text-[13px] font-semibold shadow-sm transition-colors whitespace-nowrap"
              >
                <FileDown className="w-4 h-4" />
                <span>Export PDF</span>
              </button>
            </div>
          </div>
        </div>

        {/* Top Split Matching Image 1: Combined Chart (Left) + Data Table (Right) */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 sm:gap-5">
          <div className="xl:col-span-7 rounded-2xl bg-[#fbfdff] border border-[#e2ecf8] p-3 sm:p-4">
            <CombinedSensorChart history={records} height={260} maxY={100} />
          </div>

          <div className="xl:col-span-5 rounded-2xl bg-white border border-[#e2ecf8] overflow-hidden flex flex-col">
            <div className="overflow-x-auto overflow-y-auto max-h-[325px]">
              <table className="w-full text-[12px] sm:text-[12.5px] text-left whitespace-nowrap">
                <thead className="sticky top-0 bg-[#f1f6fd] text-[#334155] border-b border-[#dce7f6]">
                  <tr>
                    <th className="py-2.5 px-3 font-bold">Waktu</th>
                    <th className="py-2.5 px-2 font-bold text-center">Suhu (°C)</th>
                    <th className="py-2.5 px-2 font-bold text-center">pH</th>
                    <th className="py-2.5 px-2 font-bold text-center">Tinggi (cm)</th>
                    <th className="py-2.5 px-2 font-bold text-center">Udara (°C / %)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eef3fa]">
                  {displayTable.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-[#64748b]">
                        Tidak ada data sensor pada rentang tanggal ini.
                      </td>
                    </tr>
                  ) : (
                    displayTable.slice(0, 80).map((row) => (
                      <tr key={row.id} className="hover:bg-[#f6faff] transition-colors">
                        <td className="py-2 px-3 font-medium text-[#334155] tabular-nums">
                          {formatTimeHMS(row.recordedAt)}
                        </td>
                        <td className="py-2 px-2 text-center font-semibold text-[#0f2755]">
                          {Number(row.temperature).toFixed(1)}
                        </td>
                        <td className="py-2 px-2 text-center font-semibold text-[#0f2755]">
                          {Number(row.ph).toFixed(1)}
                        </td>
                        <td className="py-2 px-2 text-center font-semibold text-[#0f2755]">
                          {Number(row.waterLevel).toFixed(1)}
                        </td>
                        <td className="py-2 px-2 text-center font-medium text-[#475569] tabular-nums">
                          {Number(row.roomTemp ?? 30).toFixed(1)}° / {Number(row.airHumidity ?? 72).toFixed(0)}%
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <div className="px-3.5 py-2 bg-[#f8fbff] border-t border-[#e8f0fa] text-[11.5px] text-[#64748b] flex items-center justify-between">
              <span>Menampilkan {Math.min(displayTable.length, 80)} dari {records.length} data</span>
              <span>Firebase &amp; SQLite</span>
            </div>
          </div>
        </div>

        {/* 3 Separate Historical Sensor Charts */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 pt-1">
          <div className="rounded-2xl bg-[#f7fbff] border border-[#dceafa] p-4">
            <h3 className="text-[13.5px] font-bold text-[#0f2755] mb-2">Grafik Histori Suhu (°C)</h3>
            <SingleSensorChart
              history={records}
              dataKey="temperature"
              label="Histori Suhu (°C)"
              color="#2563eb"
              fillRgba="rgba(37, 99, 235, 0.16)"
              minY={20}
              maxY={35}
              stepSize={5}
              height={155}
            />
          </div>

          <div className="rounded-2xl bg-[#f6fdf9] border border-[#d4f2e3] p-4">
            <h3 className="text-[13.5px] font-bold text-[#0f2755] mb-2">Grafik Histori pH Air</h3>
            <SingleSensorChart
              history={records}
              dataKey="ph"
              label="Histori pH"
              color="#22c55e"
              fillRgba="rgba(34, 197, 94, 0.16)"
              minY={6.5}
              maxY={8.0}
              stepSize={0.5}
              height={155}
            />
          </div>

          <div className="rounded-2xl bg-[#fffaf4] border border-[#fde4c8] p-4">
            <h3 className="text-[13.5px] font-bold text-[#0f2755] mb-2">Grafik Histori Ketinggian Air (cm)</h3>
            <SingleSensorChart
              history={records}
              dataKey="waterLevel"
              label="Histori Ketinggian Air (cm)"
              color="#f59e0b"
              fillRgba="rgba(245, 158, 11, 0.16)"
              minY={0}
              maxY={100}
              stepSize={25}
              height={155}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
