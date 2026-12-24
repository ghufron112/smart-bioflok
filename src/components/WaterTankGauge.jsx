import React, { useId } from 'react';

export const DEFAULT_TANK_HEIGHT_CM = 100;

export function calcWaterVolumePercent(waterLevelCm, maxHeightCm = DEFAULT_TANK_HEIGHT_CM) {
  const level = Number(waterLevelCm);
  if (!Number.isFinite(level) || maxHeightCm <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((level / maxHeightCm) * 100)));
}

export function getWaterVolumeStatus(percent) {
  if (percent >= 95) {
    return {
      label: 'Penuh',
      badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      waterTop: '#38bdf8',
      waterMid: '#0ea5e9',
      waterBot: '#0369a1',
      surface: '#7dd3fc',
    };
  }
  if (percent >= 50) {
    return {
      label: 'Normal',
      badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
      waterTop: '#60c5ff',
      waterMid: '#1677ff',
      waterBot: '#1249b5',
      surface: '#93c5fd',
    };
  }
  if (percent >= 25) {
    return {
      label: 'Rendah',
      badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
      waterTop: '#fbbf24',
      waterMid: '#f59e0b',
      waterBot: '#b45309',
      surface: '#fde68a',
    };
  }
  return {
    label: 'Kritis',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
    waterTop: '#fb7185',
    waterMid: '#e11d48',
    waterBot: '#9f1239',
    surface: '#fda4af',
  };
}

/**
 * Compact live-filling cylindrical tank icon for KPI summary cards.
 */
export function MiniWaterTankIcon({
  waterLevel = 70,
  maxHeightCm = DEFAULT_TANK_HEIGHT_CM,
  className = 'w-11 h-12',
}) {
  const uid = useId().replace(/:/g, '');
  const percent = calcWaterVolumePercent(waterLevel, maxHeightCm);
  const status = getWaterVolumeStatus(percent);

  // Cylinder inner liquid coordinates in 48x54 viewBox
  const topY = 12;
  const botY = 44;
  const usableH = botY - topY;
  const fillH = (percent / 100) * usableH;
  const liquidTopY = botY - fillH;

  return (
    <svg viewBox="0 0 48 54" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <defs>
        <linearGradient id={`miniGlass-${uid}`} x1="8" y1="12" x2="40" y2="44" gradientUnits="userSpaceOnUse">
          <stop stopColor="#ffffff" stopOpacity="0.85" />
          <stop offset="0.5" stopColor="#e0e7ff" stopOpacity="0.45" />
          <stop offset="1" stopColor="#c7d2fe" stopOpacity="0.7" />
        </linearGradient>
        <linearGradient id={`miniWater-${uid}`} x1="24" y1={liquidTopY} x2="24" y2="48" gradientUnits="userSpaceOnUse">
          <stop stopColor={status.waterTop} />
          <stop offset="0.55" stopColor={status.waterMid} />
          <stop offset="1" stopColor={status.waterBot} />
        </linearGradient>
        <clipPath id={`miniClip-${uid}`}>
          <path d="M9 12 H39 V44 A15 5 0 0 1 9 44 Z" />
        </clipPath>
      </defs>

      {/* Ultrasonic sensor cap on top */}
      <rect x="17" y="1.5" width="14" height="4.5" rx="2" fill="#5b21b6" />
      <circle cx="21" cy="3.75" r="1.1" fill="#ddd6fe" />
      <circle cx="27" cy="3.75" r="1.1" fill="#ddd6fe" />

      {/* Back cylinder body */}
      <path d="M9 12 H39 V44 A15 5 0 0 1 9 44 Z" fill={`url(#miniGlass-${uid})`} />

      {/* Liquid inside cylinder */}
      <g clipPath={`url(#miniClip-${uid})`}>
        {percent > 0 && (
          <>
            <path
              d={`M9 ${liquidTopY} H39 V45 A15 5 0 0 1 9 45 Z`}
              fill={`url(#miniWater-${uid})`}
              className="transition-all duration-700 ease-out"
            />
            <ellipse
              cx="24"
              cy={liquidTopY}
              rx="15"
              ry="4.2"
              fill={status.surface}
              fillOpacity="0.85"
              className="transition-all duration-700 ease-out"
            />
          </>
        )}
      </g>

      {/* Glass highlight & outline */}
      <rect x="12.5" y="14" width="3" height="27" rx="1.5" fill="#ffffff" fillOpacity="0.45" />
      <ellipse cx="24" cy="12" rx="15" ry="4.5" fill="#eef2ff" fillOpacity="0.5" stroke="#7c3aed" strokeWidth="1.5" />
      <path d="M9 12 V44 A15 5 0 0 0 39 44 V12" stroke="#7c3aed" strokeWidth="1.5" fill="none" />
    </svg>
  );
}

/**
 * Full 3D-style Cylindrical Bioflok Water Tank Gauge (0% - 100%)
 * Shows animated water level inside a cylinder, ruler scale, percentage & cm readout.
 */
export function WaterTankCylinder({
  waterLevel = 70,
  maxHeightCm = DEFAULT_TANK_HEIGHT_CM,
  isFilling = false,
  isDraining = false,
  compact = false,
  className = '',
}) {
  const uid = useId().replace(/:/g, '');
  const safeLevel = Number.isFinite(Number(waterLevel)) ? Number(waterLevel) : 0;
  const percent = calcWaterVolumePercent(safeLevel, maxHeightCm);
  const status = getWaterVolumeStatus(percent);

  // Geometry inside 160x190 SVG viewBox
  const cx = 74;
  const rx = 50;
  const ry = 14;
  const topY = 34;
  const botY = 158;
  const usableH = botY - topY;
  const fillH = (percent / 100) * usableH;
  const liquidY = botY - fillH;

  const ticks = [100, 75, 50, 25, 0];

  return (
    <div
      className={`flex ${
        compact ? 'flex-row items-center gap-3' : 'flex-col sm:flex-row items-center gap-4'
      } ${className}`}
    >
      {/* 3D Cylindrical Tank SVG */}
      <div className={`relative shrink-0 ${compact ? 'w-[104px] h-[126px]' : 'w-[138px] h-[166px]'}`}>
        <svg
          viewBox="0 0 164 190"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-full drop-shadow-sm"
          role="img"
          aria-label={`Volume air kolam ${percent} persen (${safeLevel.toFixed(1)} cm dari ${maxHeightCm} cm)`}
        >
          <defs>
            {/* Tank glass outer body gradient */}
            <linearGradient id={`tankBody-${uid}`} x1="24" y1="34" x2="124" y2="34" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#dbeafe" stopOpacity="0.65" />
              <stop offset="28%" stopColor="#ffffff" stopOpacity="0.88" />
              <stop offset="72%" stopColor="#e0f2fe" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#bfdbfe" stopOpacity="0.75" />
            </linearGradient>

            {/* Water vertical gradient */}
            <linearGradient id={`waterFill-${uid}`} x1="74" y1={liquidY} x2="74" y2={botY + ry} gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor={status.waterTop} />
              <stop offset="50%" stopColor={status.waterMid} />
              <stop offset="100%" stopColor={status.waterBot} />
            </linearGradient>

            {/* Water horizontal 3D shading overlay */}
            <linearGradient id={`waterShade-${uid}`} x1="24" y1="0" x2="124" y2="0" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#0f172a" stopOpacity="0.16" />
              <stop offset="25%" stopColor="#ffffff" stopOpacity="0.2" />
              <stop offset="65%" stopColor="#ffffff" stopOpacity="0.0" />
              <stop offset="100%" stopColor="#0f172a" stopOpacity="0.22" />
            </linearGradient>

            {/* Clip to inside of cylinder */}
            <clipPath id={`cylinderClip-${uid}`}>
              <path d={`M ${cx - rx} ${topY} H ${cx + rx} V ${botY} A ${rx} ${ry} 0 0 1 ${cx - rx} ${botY} Z`} />
            </clipPath>
          </defs>

          {/* Soft base shadow under cylinder */}
          <ellipse cx={cx} cy={botY + 14} rx={rx + 4} ry={10} fill="#0f2755" fillOpacity="0.08" />

          {/* Ultrasonic HC-SR04 sensor module mounted above tank */}
          <g>
            <rect x={cx - 20} y="4" width="40" height="12" rx="3.5" fill="#1e3a8a" />
            <circle cx={cx - 9} cy="10" r="3" fill="#93c5fd" />
            <circle cx={cx + 9} cy="10" r="3" fill="#93c5fd" />
            {/* Ultrasonic wave pulses */}
            <path d={`M ${cx - 6} 19 Q ${cx} 22 ${cx + 6} 19`} stroke="#38bdf8" strokeWidth="1.6" strokeLinecap="round" opacity="0.8" />
            <path d={`M ${cx - 9} 23 Q ${cx} 27 ${cx + 9} 23`} stroke="#38bdf8" strokeWidth="1.4" strokeLinecap="round" opacity="0.5" />
          </g>

          {/* Cylinder back rim */}
          <ellipse
            cx={cx}
            cy={topY}
            rx={rx}
            ry={ry}
            fill="#eff6ff"
            stroke="#93c5fd"
            strokeWidth="1.6"
          />

          {/* Cylinder glass body */}
          <path
            d={`M ${cx - rx} ${topY} V ${botY} A ${rx} ${ry} 0 0 0 ${cx + rx} ${botY} V ${topY}`}
            fill={`url(#tankBody-${uid})`}
          />

          {/* Bottom inner ring */}
          <ellipse
            cx={cx}
            cy={botY}
            rx={rx}
            ry={ry}
            fill="#dbeafe"
            fillOpacity="0.45"
            stroke="#93c5fd"
            strokeWidth="1"
            strokeDasharray="3 3"
          />

          {/* Animated Water Body clipped inside Cylinder */}
          <g clipPath={`url(#cylinderClip-${uid})`}>
            {percent > 0 && (
              <g className="transition-all duration-700 ease-out">
                {/* Main liquid column */}
                <path
                  d={`M ${cx - rx} ${liquidY} H ${cx + rx} V ${botY + ry} H ${cx - rx} Z`}
                  fill={`url(#waterFill-${uid})`}
                />
                {/* 3D cylindrical lighting overlay on water */}
                <path
                  d={`M ${cx - rx} ${liquidY} H ${cx + rx} V ${botY + ry} H ${cx - rx} Z`}
                  fill={`url(#waterShade-${uid})`}
                />

                {/* Subtle animated wave crest */}
                <path
                  className="tank-wave-anim"
                  d={`M ${cx - rx - 16} ${liquidY + 2} Q ${cx - 25} ${liquidY - 5}, ${cx} ${liquidY + 2} T ${cx + rx + 16} ${liquidY + 2} V ${liquidY + 14} H ${cx - rx - 16} Z`}
                  fill={status.surface}
                  fillOpacity="0.35"
                />

                {/* Bubbles inside water (extra active when filling/draining) */}
                <circle
                  cx={cx - 18}
                  cy={Math.min(botY - 12, liquidY + fillH * 0.65)}
                  r="2.5"
                  fill="#ffffff"
                  fillOpacity={isFilling ? '0.75' : '0.45'}
                  className="tank-bubble-1"
                />
                <circle
                  cx={cx + 14}
                  cy={Math.min(botY - 18, liquidY + fillH * 0.45)}
                  r="3"
                  fill="#ffffff"
                  fillOpacity={isFilling ? '0.7' : '0.35'}
                  className="tank-bubble-2"
                />
                <circle
                  cx={cx - 2}
                  cy={Math.min(botY - 10, liquidY + fillH * 0.8)}
                  r="2"
                  fill="#ffffff"
                  fillOpacity={isDraining || isFilling ? '0.7' : '0.35'}
                  className="tank-bubble-3"
                />

                {/* Elliptical 3D top surface of the water */}
                <ellipse
                  cx={cx}
                  cy={liquidY}
                  rx={rx}
                  ry={ry * 0.82}
                  fill={status.surface}
                  fillOpacity="0.92"
                />
                <ellipse
                  cx={cx}
                  cy={liquidY}
                  rx={rx - 6}
                  ry={ry * 0.5}
                  fill="#ffffff"
                  fillOpacity="0.28"
                />
              </g>
            )}
          </g>

          {/* Front glass specular vertical reflection */}
          <rect
            x={cx - rx + 10}
            y={topY + 14}
            width="8"
            height={usableH - 18}
            rx="4"
            fill="#ffffff"
            fillOpacity="0.38"
          />
          <rect
            x={cx - rx + 22}
            y={topY + 18}
            width="3"
            height={usableH - 26}
            rx="1.5"
            fill="#ffffff"
            fillOpacity="0.25"
          />

          {/* Cylinder front outline & top rim highlight */}
          <path
            d={`M ${cx - rx} ${topY} V ${botY} A ${rx} ${ry} 0 0 0 ${cx + rx} ${botY} V ${topY}`}
            stroke="#60a5fa"
            strokeWidth="2"
            fill="none"
          />
          <ellipse
            cx={cx}
            cy={topY}
            rx={rx}
            ry={ry}
            fill="none"
            stroke="#3b82f6"
            strokeWidth="2"
          />

          {/* Right-side scale ticks (0% - 100%) */}
          {ticks.map((t) => {
            const y = botY - (t / 100) * usableH;
            return (
              <g key={t}>
                <line
                  x1={cx + rx + 3}
                  y1={y}
                  x2={cx + rx + 9}
                  y2={y}
                  stroke="#64748b"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                />
                <text
                  x={cx + rx + 12}
                  y={y + 3.5}
                  fill="#475569"
                  fontSize="9.5"
                  fontWeight="700"
                  fontFamily="Plus Jakarta Sans, sans-serif"
                >
                  {t}%
                </text>
              </g>
            );
          })}

          {/* Centered Percentage Badge Overlay inside cylinder */}
          <g>
            <rect
              x={cx - 27}
              y={topY + usableH / 2 - 14}
              width="54"
              height="26"
              rx="13"
              fill="#0f2755"
              fillOpacity="0.72"
            />
            <text
              x={cx}
              y={topY + usableH / 2 + 4}
              textAnchor="middle"
              fill="#ffffff"
              fontSize="14"
              fontWeight="800"
              fontFamily="Plus Jakarta Sans, sans-serif"
            >
              {percent}%
            </text>
          </g>
        </svg>
      </div>

      {/* Info Readout beside/below cylinder */}
      <div className={`${compact ? 'text-left' : 'text-center sm:text-left'} min-w-0 space-y-1.5`}>
        <div className="flex items-center justify-center sm:justify-start gap-2 flex-wrap">
          <span className={`${compact ? 'text-[24px]' : 'text-[28px]'} font-extrabold text-[#0f2755] leading-none tabular-nums`}>
            {percent}%
          </span>
          <span
            className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold border ${status.badgeClass}`}
          >
            {status.label}
          </span>
        </div>

        <div className="text-[12px] font-semibold text-[#475569] tabular-nums">
          Tinggi: <span className="text-[#0f2755] font-bold">{safeLevel.toFixed(1)} cm</span> / {maxHeightCm} cm
        </div>

        {/* Mini horizontal fill bar */}
        <div className="w-full max-w-[160px] mx-auto sm:mx-0 h-2 rounded-full bg-[#e2edf9] overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-700 ease-out"
            style={{
              width: `${percent}%`,
              background: `linear-gradient(90deg, ${status.waterMid}, ${status.waterTop})`,
            }}
          />
        </div>

        <div className="text-[11px] text-[#64748b] leading-snug">
          {isFilling ? (
            <span className="text-emerald-600 font-semibold">▲ Pompa pengisian aktif</span>
          ) : isDraining ? (
            <span className="text-amber-600 font-semibold">▼ Pompa pengurasan aktif</span>
          ) : (
            <span>Sensor Ultrasonik HC-SR04</span>
          )}
        </div>
      </div>
    </div>
  );
}
