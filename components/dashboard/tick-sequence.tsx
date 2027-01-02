'use client';

import { cn } from '@/lib/utils';

/**
 * The last ticks as a row of digit dots. Each dot is coloured by whether the
 * current prediction would have won on that tick.
 */
export function TickSequence({
  digits,
  isWin,
  caption,
}: {
  digits: number[];
  isWin: (digit: number) => boolean;
  caption: string;
}) {
  return (
    <div className="mt-3 border-t border-white/5 pt-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">
          Tick sequence
        </span>
        <span className="text-[10px] text-slate-500">{caption}</span>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        {digits.length === 0 ? (
          <span className="text-[11px] text-slate-500">Waiting for live ticks…</span>
        ) : (
          digits.map((digit, index) => (
            <span
              key={`${index}-${digit}`}
              className={cn(
                'grid h-6 w-6 place-items-center rounded-full border text-[10px] font-semibold tabular-nums',
                isWin(digit)
                  ? 'border-[#37e6c4]/60 bg-[#37e6c4]/10 text-[#8ff5e2]'
                  : 'border-rose-400/50 bg-rose-400/10 text-rose-200'
              )}
            >
              {digit}
            </span>
          ))
        )}
      </div>
    </div>
  );
}
