'use client';

import { cn } from '@/lib/utils';

/**
 * One digit on the Lab ring: the live frequency of that digit in the current
 * window, drawn as an arc. Hottest, coldest and the selected digit are
 * highlighted.
 */
export function DigitRing({
  digit,
  percentage,
  selected,
  hottest,
  coldest,
  onSelect,
}: {
  digit: number;
  percentage: number;
  selected: boolean;
  hottest: boolean;
  coldest: boolean;
  onSelect: (digit: number) => void;
}) {
  const radius = 22;
  const circumference = 2 * Math.PI * radius;
  const dash = (Math.max(0, Math.min(100, percentage)) / 100) * circumference;
  const stroke = selected
    ? '#fbbf24'
    : hottest
      ? '#37e6c4'
      : coldest
        ? '#60a5fa'
        : 'rgba(255,255,255,0.22)';
  const caption = selected ? 'Selected' : hottest ? 'Hot' : coldest ? 'Cold' : '';

  return (
    <button
      type="button"
      onClick={() => onSelect(digit)}
      aria-pressed={selected}
      aria-label={`Digit ${digit}, ${percentage.toFixed(2)} percent`}
      className="group flex flex-col items-center gap-1"
    >
      <svg viewBox="0 0 56 56" className="h-14 w-14">
        <circle cx="28" cy="28" r={radius} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="3" />
        <circle
          cx="28"
          cy="28"
          r={radius}
          fill="none"
          stroke={stroke}
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circumference}`}
          transform="rotate(-90 28 28)"
        />
        <text x="28" y="26" textAnchor="middle" className="fill-white text-[13px] font-semibold">
          {digit}
        </text>
        <text x="28" y="36" textAnchor="middle" className="fill-slate-400 text-[7px]">
          {percentage.toFixed(2)}%
        </text>
      </svg>
      <span
        className={cn(
          'text-[9px] uppercase tracking-[0.12em]',
          selected ? 'text-amber-300' : 'text-slate-500'
        )}
      >
        {caption || '\u00a0'}
      </span>
    </button>
  );
}
