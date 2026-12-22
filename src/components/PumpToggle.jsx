import React from 'react';

export default function PumpToggle({ active, disabled, onToggle, size = 'md' }) {
  const isLarge = size === 'lg';
  const trackCls = isLarge ? 'w-[126px] h-[50px]' : 'w-[106px] h-[44px]';
  const knobCls = isLarge ? 'w-[40px] h-[40px]' : 'w-[34px] h-[34px]';
  const translateCls = isLarge
    ? active
      ? 'translate-x-[79px]'
      : 'translate-x-[5px]'
    : active
      ? 'translate-x-[65px]'
      : 'translate-x-[5px]';

  return (
    <button
      type="button"
      role="switch"
      aria-checked={active}
      disabled={disabled}
      onClick={() => onToggle(!active)}
      className={`relative inline-flex items-center rounded-full transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-blue-400/60 select-none ${trackCls} ${
        active
          ? 'bg-gradient-to-r from-[#1474ff] to-[#1e88ff] shadow-inner'
          : 'bg-[#e3e9f2] border border-[#d4dde9]'
      } ${disabled ? 'opacity-60 cursor-wait' : 'cursor-pointer'}`}
    >
      {/* ON / OFF Label inside the pill matching reference */}
      <span
        className={`absolute font-bold tracking-wide transition-opacity duration-150 ${
          isLarge ? 'text-[15px]' : 'text-[14px]'
        } ${active ? 'left-4 text-white' : 'right-4 text-[#475569]'}`}
      >
        {active ? 'ON' : 'OFF'}
      </span>

      {/* Sliding white circular knob */}
      <span
        className={`inline-block rounded-full bg-white shadow-md transform transition-transform duration-200 ${knobCls} ${translateCls}`}
      />
    </button>
  );
}
