'use client';

import { cn } from '@/lib/utils';

/**
 * One digit on the dashboard ring: the live frequency of that digit in the
 * selected tick window, drawn as an arc. Hottest, coldest and the selected
 * digit are highlighted.
 */
export function DigitGauge({
  digit,
  percentage,
  maxPercentage,
  selected,
  hottest,
  coldest,
  onSelect,
}: {
  digit: number;
  percentage: number;
  maxPercentage: number;
  selected: boolean;
  hottest: boolean;
  coldest: boolean;
  onSelect: (digit: number) => void;
}) {
  const radius = 30;
  const circumference = 2 * Math.PI * radius;
  // Arcs are drawn relative to the busiest digit so the differences between
  // digits stay readable on a 100-tick window.
  const fraction = Math.max(
    0.06,
    Math.min(0.95, (percentage / Math.max(maxPercentage, 1)) * 0.75)
  );
  const dash = fraction * circumference;
  const stroke = selected
    ? '#fbbf24'
    : hottest
      ? '#37e6c4'
      : coldest
        ? '#fb7185'
        : 'rgba(148,163,184,0.45)';
  const caption = hottest ? 'HOT' : coldest ? 'COLD' : 'NEUTRAL';

  return (
    <button
      type="button"
      onClick={() => onSelect(digit)}
      aria-pressed={selected}
      aria-label={`Digit ${digit}, ${percentage.toFixed(2)} percent`}
      className="group flex flex-col items-center gap-1"
    >
      <svg
        viewBox="0 0 76 76"
        className={cn(
          'h-16 w-16 transition-transform group-hover:scale-105 sm:h-[74px] sm:w-[74px]',
          selected && 'drop-shadow-[0_0_10px_rgba(251,191,36,0.55)]'
        )}
      >
        <circle
          cx="38"
          cy="38"
          r={radius}
          fill="rgba(255,255,255,0.02)"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth="3"
        />
        <circle
          cx="38"
          cy="38"
          r={radius}
          fill="none"
          stroke={stroke}
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circumference}`}
          transform="rotate(-90 38 38)"
          className="transition-all duration-500"
        />
        <text x="38" y="37" textAnchor="middle" className="fill-white text-[18px] font-semibold">
          {digit}
        </text>
        <text x="38" y="49" textAnchor="middle" className="fill-slate-400 text-[8.5px]">
          {percentage.toFixed(2)}%
        </text>
      </svg>
      <span
        className={cn(
          'text-[9px] font-semibold uppercase tracking-[0.14em]',
          selected
            ? hottest
              ? 'text-[#37e6c4]'
              : coldest
                ? 'text-rose-400'
                : 'text-amber-300'
            : 'text-transparent'
        )}
      >
        {caption}
      </span>
    </button>
  );
}
