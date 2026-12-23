import React from 'react';

export function BioflokLogo({ className = 'w-14 h-14' }) {
  return (
    <svg viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <defs>
        <linearGradient id="logoWater" x1="12" y1="44" x2="68" y2="70" gradientUnits="userSpaceOnUse">
          <stop stopColor="#38bdf8" />
          <stop offset="1" stopColor="#1d4ed8" />
        </linearGradient>
        <linearGradient id="logoFish" x1="18" y1="22" x2="54" y2="48" gradientUnits="userSpaceOnUse">
          <stop stopColor="#7dd3fc" />
          <stop offset="1" stopColor="#2563eb" />
        </linearGradient>
        <linearGradient id="logoLeaf" x1="48" y1="12" x2="66" y2="34" gradientUnits="userSpaceOnUse">
          <stop stopColor="#4ade80" />
          <stop offset="1" stopColor="#16a34a" />
        </linearGradient>
      </defs>
      {/* Subtle circular aura */}
      <circle cx="40" cy="40" r="36" fill="#0f2d6b" fillOpacity="0.45" stroke="#38bdf8" strokeOpacity="0.25" strokeWidth="1.5" />
      {/* Green bioflok leaves top right */}
      <path d="M51 32C51 20 60 14 66 14C66 22 61 30 51 32Z" fill="url(#logoLeaf)" />
      <path d="M49 33C46 24 41 18 35 18C36 25 41 31 49 33Z" fill="#22c55e" fillOpacity="0.9" />
      {/* Stylized curved fish */}
      <path
        d="M17 44C21 29 36 23 48 29C42 33 40 38 43 43C33 44 25 46 17 44Z"
        fill="url(#logoFish)"
      />
      {/* Fish tail */}
      <path d="M46 30L56 24L52 35L46 30Z" fill="#60a5fa" />
      {/* Fish eye */}
      <circle cx="27" cy="36" r="2" fill="#ffffff" />
      {/* Water waves */}
      <path
        d="M14 52C22 45 32 55 41 51C50 47 58 49 66 44C62 58 52 66 40 66C28 66 18 60 14 52Z"
        fill="url(#logoWater)"
      />
      <path
        d="M20 57C28 53 36 60 46 56C53 53 58 54 62 52"
        stroke="#bae6fd"
        strokeWidth="2"
        strokeLinecap="round"
        strokeOpacity="0.7"
      />
    </svg>
  );
}

export function WaterDropletIcon({ className = 'w-11 h-11' }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <defs>
        <linearGradient id="dropGrad" x1="24" y1="5" x2="24" y2="43" gradientUnits="userSpaceOnUse">
          <stop stopColor="#60c5ff" />
          <stop offset="0.55" stopColor="#2088f8" />
          <stop offset="1" stopColor="#1262d6" />
        </linearGradient>
      </defs>
      <path
        d="M24 5C24 5 10 20.2 10 30C10 37.732 16.268 43 24 43C31.732 43 38 37.732 38 30C38 20.2 24 5 24 5Z"
        fill="url(#dropGrad)"
      />
      <path
        d="M17.5 31C17.5 34.5 20 37.2 23.2 37.8"
        stroke="#bae6fd"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeOpacity="0.85"
      />
      <ellipse cx="19" cy="23" rx="2.2" ry="4" transform="rotate(-18 19 23)" fill="#ffffff" fillOpacity="0.45" />
    </svg>
  );
}

export function PhDropletIcon({ className = 'w-11 h-11' }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <defs>
        <linearGradient id="phGrad" x1="24" y1="5" x2="24" y2="43" gradientUnits="userSpaceOnUse">
          <stop stopColor="#38d9c0" />
          <stop offset="0.55" stopColor="#0ea5e9" />
          <stop offset="1" stopColor="#0284c7" />
        </linearGradient>
      </defs>
      <path
        d="M24 5C24 5 10 20.2 10 30C10 37.732 16.268 43 24 43C31.732 43 38 37.732 38 30C38 20.2 24 5 24 5Z"
        fill="url(#phGrad)"
      />
      <text
        x="24"
        y="34"
        textAnchor="middle"
        fill="#ffffff"
        fontSize="13.5"
        fontWeight="800"
        fontFamily="Plus Jakarta Sans, sans-serif"
      >
        pH
      </text>
    </svg>
  );
}

export function TurbidityBeakerIcon({ className = 'w-11 h-11' }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <defs>
        <linearGradient id="beakerBody" x1="12" y1="12" x2="36" y2="42" gradientUnits="userSpaceOnUse">
          <stop stopColor="#a78bfa" />
          <stop offset="1" stopColor="#6d28d9" />
        </linearGradient>
      </defs>
      {/* Rim */}
      <rect x="11" y="10" width="26" height="4.5" rx="2.2" fill="#7c3aed" />
      {/* Beaker glass */}
      <path
        d="M14 14.5H34V35C34 38.3137 31.3137 41 28 41H20C16.6863 41 14 38.3137 14 35V14.5Z"
        fill="#ddd6fe"
        stroke="#8b5cf6"
        strokeWidth="1.5"
      />
      {/* Liquid inside */}
      <path
        d="M15 24.5C18.5 23 22 26 25.5 24.5C28.5 23.2 31 24 33 24.5V35C33 37.7614 30.7614 40 28 40H20C17.2386 40 15 37.7614 15 35V24.5Z"
        fill="url(#beakerBody)"
      />
      {/* Suspended particles */}
      <circle cx="20" cy="31" r="1.4" fill="#ede9fe" />
      <circle cx="27" cy="34" r="1.6" fill="#ede9fe" />
      <circle cx="24" cy="28.5" r="1.1" fill="#ede9fe" />
      {/* Measurement marks */}
      <line x1="16" y1="19" x2="20" y2="19" stroke="#7c3aed" strokeWidth="1.6" strokeLinecap="round" />
      <line x1="16" y1="23" x2="19" y2="23" stroke="#7c3aed" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function OrangeFlaskIcon({ className = 'w-9 h-9' }) {
  return (
    <svg viewBox="0 0 44 44" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <path d="M17 7H27V11H25V17.5L34.5 33.5C35.5 35.2 34.3 37.5 32.3 37.5H11.7C9.7 37.5 8.5 35.2 9.5 33.5L19 17.5V11H17V7Z" fill="#ffedd5" stroke="#f97316" strokeWidth="1.8" />
      <path d="M13.5 27.5H30.5L33.8 33.2C34.4 34.3 33.6 35.8 32.3 35.8H11.7C10.4 35.8 9.6 34.3 10.2 33.2L13.5 27.5Z" fill="#f97316" />
      <circle cx="19" cy="32" r="1.3" fill="#ffedd5" />
      <circle cx="25" cy="33" r="1.1" fill="#ffedd5" />
    </svg>
  );
}

export function WaterLevelPurpleIcon({ className = 'w-11 h-11' }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <defs>
        <linearGradient id="levelPurpleGrad" x1="12" y1="18" x2="36" y2="42" gradientUnits="userSpaceOnUse">
          <stop stopColor="#a78bfa" />
          <stop offset="1" stopColor="#6d28d9" />
        </linearGradient>
      </defs>
      {/* Ultrasonic sensor module bar on top */}
      <rect x="13" y="6" width="22" height="6" rx="2.5" fill="#7c3aed" />
      <circle cx="19" cy="9" r="1.7" fill="#ede9fe" />
      <circle cx="29" cy="9" r="1.7" fill="#ede9fe" />
      {/* Tank frame */}
      <rect x="12" y="14" width="24" height="27" rx="4" fill="#ede9fe" stroke="#8b5cf6" strokeWidth="1.6" />
      {/* Water fill */}
      <path
        d="M13 24C16.5 22.5 20 25.5 24 24C28 22.5 31.5 24 35 24V37C35 38.6569 33.6569 40 32 40H16C14.3431 40 13 38.6569 13 37V24Z"
        fill="url(#levelPurpleGrad)"
      />
      {/* Ruler tick marks */}
      <line x1="15" y1="19" x2="20" y2="19" stroke="#7c3aed" strokeWidth="1.6" strokeLinecap="round" />
      <line x1="15" y1="28" x2="20" y2="28" stroke="#ede9fe" strokeWidth="1.6" strokeLinecap="round" />
      <line x1="15" y1="34" x2="22" y2="34" stroke="#ede9fe" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function WaterLevelOrangeIcon({ className = 'w-9 h-9' }) {
  return (
    <svg viewBox="0 0 44 44" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <rect x="11" y="6" width="22" height="5.5" rx="2" fill="#ea580c" />
      <circle cx="17" cy="8.7" r="1.4" fill="#ffedd5" />
      <circle cx="27" cy="8.7" r="1.4" fill="#ffedd5" />
      <rect x="10" y="13.5" width="24" height="24.5" rx="4" fill="#ffedd5" stroke="#f97316" strokeWidth="1.7" />
      <path
        d="M11 23.5C14.5 22 18 25 22 23.5C26 22 29.5 23.5 33 23.5V34.5C33 35.8807 31.8807 37 30.5 37H13.5C12.1193 37 11 35.8807 11 34.5V23.5Z"
        fill="#f97316"
      />
      <line x1="13.5" y1="28" x2="18.5" y2="28" stroke="#ffedd5" strokeWidth="1.6" strokeLinecap="round" />
      <line x1="13.5" y1="32.5" x2="20.5" y2="32.5" stroke="#ffedd5" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function WifiSignalIcon({ online = true, className = 'w-11 h-11' }) {
  const color = online ? '#14b8a6' : '#ef4444';
  const light = online ? '#2dd4bf' : '#f87171';
  return (
    <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <path d="M8 20C16.8 11.8 31.2 11.8 40 20" stroke={color} strokeWidth="4" strokeLinecap="round" />
      <path d="M13.5 26.5C19.3 21 28.7 21 34.5 26.5" stroke={light} strokeWidth="4" strokeLinecap="round" />
      <path d="M19 33C21.8 30.3 26.2 30.3 29 33" stroke={color} strokeWidth="4" strokeLinecap="round" />
      <circle cx="24" cy="39" r="3" fill={color} />
    </svg>
  );
}

export function DrainPumpIcon({ active = false, className = 'w-14 h-12' }) {
  return (
    <svg viewBox="0 0 64 54" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      {/* Water splash droplets when active */}
      <circle cx="16" cy="14" r="2.2" fill="#38bdf8" opacity={active ? 1 : 0.45} />
      <circle cx="48" cy="12" r="2.5" fill="#38bdf8" opacity={active ? 1 : 0.45} />
      <circle cx="52" cy="20" r="1.8" fill="#60a5fa" opacity={active ? 1 : 0.45} />
      {/* Pump cloud/housing body */}
      <path
        d="M17 37C12.5 37 9 33.5 9 29C9 25 12 21.7 15.8 21.1C17.4 15.3 22.7 11 29 11C36.2 11 42 16.5 42.6 23.5C46.8 24.1 50 27.7 50 32C50 34.8 47.8 37 45 37H17Z"
        fill="url(#drainPumpGrad)"
      />
      {/* Impeller/plus center */}
      <circle cx="29" cy="26" r="7" fill="#ffffff" fillOpacity="0.92" />
      <path d="M29 21.5V30.5M24.5 26H33.5" stroke="#1677ff" strokeWidth="2.8" strokeLinecap="round" />
      {/* Base stand */}
      <rect x="18" y="39" width="24" height="4.5" rx="2.2" fill="#1d4ed8" />
      {/* Discharge pipe */}
      <rect x="46" y="25" width="9" height="6" rx="2" fill="#3b82f6" />
      <defs>
        <linearGradient id="drainPumpGrad" x1="12" y1="11" x2="48" y2="38" gradientUnits="userSpaceOnUse">
          <stop stopColor="#38bdf8" />
          <stop offset="1" stopColor="#1677ff" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function FillPumpIcon({ active = false, className = 'w-14 h-12' }) {
  return (
    <svg viewBox="0 0 64 54" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      {/* Horizontal pipe + elbow */}
      <path
        d="M12 34V22C12 18.6863 14.6863 16 18 16H42C45.3137 16 48 18.6863 48 22V28"
        stroke="#64748b"
        strokeWidth="7.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M12 34V22C12 18.6863 14.6863 16 18 16H42C45.3137 16 48 18.6863 48 22V28"
        stroke="#94a3b8"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Valve flange */}
      <rect x="26" y="10" width="12" height="12" rx="3" fill="#2563eb" />
      <rect x="23" y="8" width="18" height="3.5" rx="1.75" fill="#1d4ed8" />
      {/* Pipe collars */}
      <rect x="7" y="32" width="10" height="4" rx="1.5" fill="#3b82f6" />
      <rect x="43" y="26" width="10" height="4" rx="1.5" fill="#3b82f6" />
      {/* Flowing water stream */}
      <path
        d="M45 31C45 31 44 39 43 44C45.5 45.5 50.5 45.5 53 44C52 39 51 31 51 31H45Z"
        fill="url(#waterStream)"
        opacity={active ? 1 : 0.65}
      />
      <defs>
        <linearGradient id="waterStream" x1="48" y1="31" x2="48" y2="45" gradientUnits="userSpaceOnUse">
          <stop stopColor="#38bdf8" />
          <stop offset="1" stopColor="#0284c7" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function SparklineSvg({ data = [], color = '#2563eb', className = 'w-16 h-9' }) {
  if (!data || data.length < 2) {
    return (
      <svg viewBox="0 0 70 34" fill="none" className={className}>
        <path d="M2 24 C 14 14, 24 28, 36 18 C 48 8, 56 22, 68 12" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    );
  }

  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const width = 70;
  const height = 34;
  const padY = 5;

  const points = data.map((val, idx) => {
    const x = (idx / (data.length - 1)) * (width - 4) + 2;
    const y = height - padY - ((val - min) / range) * (height - padY * 2);
    return [x, y];
  });

  // Smooth quadratic curve path
  let d = `M ${points[0][0].toFixed(1)} ${points[0][1].toFixed(1)}`;
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    const midX = ((prev[0] + curr[0]) / 2).toFixed(1);
    const midY = ((prev[1] + curr[1]) / 2).toFixed(1);
    d += ` Q ${prev[0].toFixed(1)} ${prev[1].toFixed(1)}, ${midX} ${midY}`;
  }
  const last = points[points.length - 1];
  d += ` L ${last[0].toFixed(1)} ${last[1].toFixed(1)}`;

  return (
    <svg viewBox="0 0 70 34" fill="none" className={className}>
      <path d={d} stroke={color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function DecorativeCornerFish() {
  return (
    <div className="pointer-events-none fixed bottom-0 right-0 z-0 overflow-hidden opacity-85 select-none hidden sm:block">
      <svg width="240" height="82" viewBox="0 0 240 82" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="cornerWave1" x1="0" y1="45" x2="240" y2="82" gradientUnits="userSpaceOnUse">
            <stop stopColor="#93c5fd" stopOpacity="0.25" />
            <stop offset="1" stopColor="#2563eb" stopOpacity="0.55" />
          </linearGradient>
          <linearGradient id="cornerFish" x1="148" y1="16" x2="212" y2="62" gradientUnits="userSpaceOnUse">
            <stop stopColor="#38bdf8" />
            <stop offset="1" stopColor="#1d4ed8" />
          </linearGradient>
        </defs>
        <path
          d="M0 72C48 56 88 74 136 58C178 44 208 42 240 28V82H0V72Z"
          fill="url(#cornerWave1)"
        />
        <path
          d="M42 82C86 64 136 74 184 56C208 47 224 46 240 40V82H42Z"
          fill="#60a5fa"
          fillOpacity="0.25"
        />
        {/* Blue jumping fish matching Image 2 bottom right */}
        <g transform="translate(148, 12) rotate(18)">
          <path
            d="M4 26C14 8 38 6 54 20C44 28 30 34 14 32C9 31 6 29 4 26Z"
            fill="url(#cornerFish)"
          />
          <path d="M51 19L66 10L60 28L51 19Z" fill="#2563eb" />
          <path d="M24 12C29 6 37 6 41 11" fill="#60a5fa" />
          <circle cx="16" cy="21" r="2.2" fill="#ffffff" />
          <circle cx="15.5" cy="21" r="1.1" fill="#0f172a" />
        </g>
      </svg>
    </div>
  );
}

export function SidebarWaves() {
  return (
    <div className="pointer-events-none absolute bottom-0 left-0 right-0 overflow-hidden opacity-45">
      <svg viewBox="0 0 240 80" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-16">
        <path
          d="M0 36C40 18 85 52 135 34C185 16 210 38 240 24V80H0V36Z"
          fill="#1d4ed8"
          fillOpacity="0.45"
        />
        <path
          d="M0 52C50 38 95 66 150 48C195 34 220 50 240 42V80H0V52Z"
          fill="#38bdf8"
          fillOpacity="0.25"
        />
      </svg>
    </div>
  );
}
