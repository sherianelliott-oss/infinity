'use client';

import { Localize } from '@deriv-com/translations';
import type { Tick } from '../lib/types';
import type { ActiveSymbol } from '../lib/types';

interface CurrentTickDisplayProps {
  tick: Tick | null;
  lastDigit: number | null;
  activeSymbol: ActiveSymbol | null;
  pipSize: number;
}

export function CurrentTickDisplay({
  tick,
  lastDigit,
  activeSymbol,
  pipSize,
}: CurrentTickDisplayProps) {
  if (!tick || !activeSymbol) {
    return (
      <div className="text-center py-3 sm:py-6">
        <div className="text-xl sm:text-2xl font-mono text-muted-foreground">---</div>
      </div>
    );
  }

  const priceStr = tick.quote.toFixed(pipSize);
  const priceWithoutLast = priceStr.slice(0, -1);
  const lastDigitStr = priceStr.slice(-1);

  return (
    <div className="text-center py-2 sm:py-4">
      <div className="font-mono text-3xl font-bold tracking-tight tabular-nums sm:text-5xl">
        <span className="text-foreground">{priceWithoutLast}</span>
        <span className="text-primary drop-shadow-[0_0_14px_rgb(34_211_238/0.55)]">
          {lastDigitStr}
        </span>
      </div>
      <div className="mt-2 inline-flex items-center gap-2 text-[11px] sm:text-xs text-muted-foreground">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 infinity-pulse" aria-hidden />
        <span>
          <Localize i18n_default_text="Last Digit:" />
        </span>
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary font-bold text-primary-foreground shadow-[0_0_18px_rgb(34_211_238/0.45)]">
          {lastDigit}
        </span>
      </div>
    </div>
  );
}
