'use client';

import { Localize } from '@deriv-com/translations';
import { cn } from '@/lib/utils';
import type { DigitStats } from '../lib/types';

interface DigitStatsBarProps {
  digitStats: DigitStats;
  selectedDigit: number;
  onDigitSelect: (digit: number) => void;
}

const RING_RADIUS = 21;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export function DigitStatsBar({
  digitStats,
  selectedDigit,
  onDigitSelect,
}: DigitStatsBarProps) {
  const maxPct = Math.max(...digitStats.percentages);
  const minPct = Math.min(...digitStats.percentages);
  const hasTicks = digitStats.totalTicks > 0;

  return (
    <div className="h-full flex flex-col min-h-0">
      <div className="mb-2 flex items-center justify-between gap-2 sm:mb-3">
        <span className="text-xs sm:text-sm text-muted-foreground">
          <Localize i18n_default_text="Last digit prediction" />
        </span>
        <span className="text-[11px] text-muted-foreground">
          <Localize i18n_default_text="Analyzed" />:{' '}
          <span className="font-semibold tabular-nums text-foreground">
            {digitStats.totalTicks}
          </span>{' '}
          <Localize i18n_default_text="ticks" />
        </span>
      </div>
      <div className="flex-1 flex items-center min-h-0">
        <div className="grid grid-cols-5 gap-x-2 gap-y-3 place-items-center w-full">
          {digitStats.percentages.map((pct, digit) => {
            const isSelected = digit === selectedDigit;
            const isHighest = hasTicks && pct === maxPct;
            const isLowest = hasTicks && pct === minPct;
            const ringFraction = hasTicks && maxPct > 0 ? Math.min(1, pct / maxPct) : 0;
            const ringOffset = RING_CIRCUMFERENCE * (1 - ringFraction);
            const ringClass = isSelected
              ? 'text-primary'
              : isHighest
                ? 'text-emerald-500'
                : isLowest
                  ? 'text-rose-500'
                  : 'text-primary/50';

            return (
              <button
                key={digit}
                type="button"
                onClick={() => onDigitSelect(digit)}
                aria-pressed={isSelected}
                className="group flex flex-col items-center gap-1 rounded-xl p-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span
                  className={cn(
                    'relative flex h-12 w-12 items-center justify-center rounded-full transition-all sm:h-14 sm:w-14',
                    isSelected
                      ? 'bg-primary/15 shadow-[0_0_22px_rgb(34_211_238/0.35)]'
                      : 'bg-muted/40 group-hover:bg-muted/70'
                  )}
                >
                  <svg
                    viewBox="0 0 48 48"
                    className="absolute inset-0 h-full w-full -rotate-90"
                    aria-hidden
                  >
                    <circle
                      cx="24"
                      cy="24"
                      r={RING_RADIUS}
                      fill="none"
                      strokeWidth="3"
                      className="infinity-ring-track"
                    />
                    <circle
                      cx="24"
                      cy="24"
                      r={RING_RADIUS}
                      fill="none"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeDasharray={RING_CIRCUMFERENCE}
                      strokeDashoffset={ringOffset}
                      className={cn('stroke-current transition-all duration-500', ringClass)}
                    />
                  </svg>
                  <span
                    className={cn(
                      'relative text-base font-bold tabular-nums sm:text-xl',
                      isSelected ? 'text-primary' : 'text-foreground'
                    )}
                  >
                    {digit}
                  </span>
                </span>
                <span
                  className={cn(
                    'text-[11px] font-mono tabular-nums sm:text-xs',
                    isHighest && 'text-emerald-500 font-semibold',
                    isLowest && 'text-rose-500 font-semibold',
                    !isHighest && !isLowest && 'text-muted-foreground'
                  )}
                >
                  {pct.toFixed(1)}%
                </span>
                <span className="text-[10px] tabular-nums text-muted-foreground/70">
                  {digitStats.counts[digit]}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
