import React, { useMemo } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import { formatTimeHM } from '../hooks/useBioflokData';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

function downsample(data, maxPoints = 14) {
  if (!data || data.length <= maxPoints) return data || [];
  const step = (data.length - 1) / (maxPoints - 1);
  const result = [];
  for (let i = 0; i < maxPoints; i++) {
    result.push(data[Math.round(i * step)]);
  }
  return result;
}

export function CombinedSensorChart({ history = [], height = 220, maxY = 100 }) {
  const sampled = useMemo(() => downsample(history, 10), [history]);

  const chartData = useMemo(() => {
    const labels = sampled.map((item) => formatTimeHM(item.recordedAt));
    return {
      labels,
      datasets: [
        {
          label: 'Ketinggian Air (cm)',
          data: sampled.map((d) => d.waterLevel),
          borderColor: '#f59e0b',
          backgroundColor: (ctx) => {
            const chart = ctx.chart;
            const { ctx: c, chartArea } = chart;
            if (!chartArea) return 'rgba(245, 158, 11, 0.08)';
            const grad = c.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
            grad.addColorStop(0, 'rgba(245, 158, 11, 0.16)');
            grad.addColorStop(1, 'rgba(245, 158, 11, 0.0)');
            return grad;
          },
          fill: true,
          tension: 0.42,
          borderWidth: 2.5,
          pointRadius: 4,
          pointHoverRadius: 6,
          pointBackgroundColor: '#f59e0b',
          pointBorderColor: '#ffffff',
          pointBorderWidth: 1.5,
        },
        {
          label: 'Suhu (°C)',
          data: sampled.map((d) => d.temperature),
          borderColor: '#2563eb',
          backgroundColor: (ctx) => {
            const chart = ctx.chart;
            const { ctx: c, chartArea } = chart;
            if (!chartArea) return 'rgba(37, 99, 235, 0.10)';
            const grad = c.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
            grad.addColorStop(0, 'rgba(37, 99, 235, 0.18)');
            grad.addColorStop(1, 'rgba(37, 99, 235, 0.0)');
            return grad;
          },
          fill: true,
          tension: 0.42,
          borderWidth: 2.5,
          pointRadius: 4,
          pointHoverRadius: 6,
          pointBackgroundColor: '#2563eb',
          pointBorderColor: '#ffffff',
          pointBorderWidth: 1.5,
        },
        {
          label: 'pH',
          data: sampled.map((d) => d.ph),
          borderColor: '#22c55e',
          backgroundColor: (ctx) => {
            const chart = ctx.chart;
            const { ctx: c, chartArea } = chart;
            if (!chartArea) return 'rgba(34, 197, 94, 0.08)';
            const grad = c.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
            grad.addColorStop(0, 'rgba(34, 197, 94, 0.14)');
            grad.addColorStop(1, 'rgba(34, 197, 94, 0.0)');
            return grad;
          },
          fill: true,
          tension: 0.42,
          borderWidth: 2.5,
          pointRadius: 4,
          pointHoverRadius: 6,
          pointBackgroundColor: '#22c55e',
          pointBorderColor: '#ffffff',
          pointBorderWidth: 1.5,
        },
      ],
    };
  }, [sampled]);

  const options = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: 'index',
        intersect: false,
      },
      plugins: {
        legend: {
          display: false, // Custom centered dot legend matching reference
        },
        tooltip: {
          backgroundColor: '#0f2755',
          titleColor: '#e2e8f0',
          bodyColor: '#ffffff',
          padding: 10,
          cornerRadius: 8,
          displayColors: true,
        },
      },
      scales: {
        x: {
          grid: {
            color: 'rgba(203, 213, 225, 0.35)',
            drawTicks: false,
          },
          border: { display: false },
          ticks: {
            color: '#64748b',
            font: { size: 11, family: 'Plus Jakarta Sans, sans-serif' },
            padding: 8,
            maxRotation: 0,
          },
        },
        y: {
          min: 0,
          suggestedMax: maxY,
          grid: {
            color: 'rgba(203, 213, 225, 0.45)',
            drawTicks: false,
          },
          border: { display: false },
          ticks: {
            stepSize: 20,
            color: '#64748b',
            font: { size: 11, family: 'Plus Jakarta Sans, sans-serif' },
            padding: 8,
          },
        },
      },
    }),
    [maxY]
  );

  return (
    <div className="w-full min-w-0">
      {/* Custom centered legend exactly like reference */}
      <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-5 mb-2 text-[11.5px] sm:text-[12.5px] font-medium text-[#334155]">
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#2563eb] shrink-0" />
          <span>Suhu (°C)</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#22c55e] shrink-0" />
          <span>pH</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#f59e0b] shrink-0" />
          <span>Ketinggian Air (cm)</span>
        </div>
      </div>

      <div className="relative w-full" style={{ height }}>
        <Line data={chartData} options={options} />
      </div>
    </div>
  );
}

export function SingleSensorChart({
  history = [],
  dataKey,
  label,
  color = '#2563eb',
  fillRgba = 'rgba(37, 99, 235, 0.16)',
  minY,
  maxY,
  stepSize,
  height = 175,
}) {
  const sampled = useMemo(() => downsample(history, 12), [history]);

  const chartData = useMemo(() => {
    return {
      labels: sampled.map((d) => formatTimeHM(d.recordedAt)),
      datasets: [
        {
          label,
          data: sampled.map((d) => d[dataKey]),
          borderColor: color,
          backgroundColor: (ctx) => {
            const chart = ctx.chart;
            const { ctx: c, chartArea } = chart;
            if (!chartArea) return fillRgba;
            const grad = c.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
            grad.addColorStop(0, fillRgba);
            grad.addColorStop(1, 'rgba(255, 255, 255, 0.0)');
            return grad;
          },
          fill: true,
          tension: 0.38,
          borderWidth: 2.2,
          pointRadius: 3,
          pointHoverRadius: 5,
          pointBackgroundColor: color,
          pointBorderColor: '#ffffff',
          pointBorderWidth: 1.2,
        },
      ],
    };
  }, [sampled, dataKey, label, color, fillRgba]);

  const options = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#0f2755',
          padding: 9,
          cornerRadius: 8,
        },
      },
      scales: {
        x: {
          grid: { display: false },
          border: { display: false },
          ticks: {
            color: '#64748b',
            font: { size: 10.5 },
            maxTicksLimit: 5,
          },
        },
        y: {
          min: minY,
          max: maxY,
          grid: {
            color: 'rgba(203, 213, 225, 0.45)',
            drawTicks: false,
          },
          border: { display: false },
          ticks: {
            stepSize,
            color: '#64748b',
            font: { size: 10.5 },
            padding: 6,
          },
        },
      },
    }),
    [minY, maxY, stepSize]
  );

  return (
    <div className="relative w-full" style={{ height }}>
      <Line data={chartData} options={options} />
    </div>
  );
}
