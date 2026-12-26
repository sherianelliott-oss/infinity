'use client';

import { Localize } from '@deriv-com/translations';
import { cn } from '@/lib/utils';
import { getLastDigit } from '../lib/digit-stats';
import type { ContractMode, TradeType } from '../lib/types';

interface RecentTicksProps {
  prices: number[];
  pipSize: number;
  tradeType: TradeType;
  contractMode: ContractMode;
  selectedDigit: number;
  /** How many recent ticks to show. */
  limit?: number;
}

interface TickOutcome {
  code: string;
  win: boolean;
}

/** Outcome of a single tick against the current contract prediction. */
function getOutcome(digit: number, contractMode: ContractMode, selectedDigit: number): TickOutcome {
  switch (contractMode) {
    case 'DIGITMATCH':
      return { code: 'M', win: digit === selectedDigit };
    case 'DIGITDIFF':
      return { code: 'D', win: digit !== selectedDigit };
    case 'DIGITOVER':
      return { code: 'O', win: digit > selectedDigit };
    case 'DIGITUNDER':
      return { code: 'U', win: digit < selectedDigit };
    case 'DIGITEVEN':
      return { code: 'E', win: digit % 2 === 0 };
    case 'DIGITODD':
      return { code: 'O', win: digit % 2 !== 0 };
  }
}

function getLegend(tradeType: TradeType): { win: string; lose: string } {
  switch (tradeType) {
    case 'matches-differs':
      return { win: 'M = Match', lose: 'D = Differs' };
    case 'over-under':
      return { win: 'O = Over', lose: 'U = Under' };
    case 'even-odd':
      return { win: 'E = Even', lose: 'O = Odd' };
  }
}

export function RecentTicks({
  prices,
  pipSize,
  tradeType,
  contractMode,
  selectedDigit,
  limit = 10,
}: RecentTicksProps) {
  const recent = prices.slice(-limit).reverse();
  const legend = getLegend(tradeType);

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs sm:text-sm text-muted-foreground">
          <Localize i18n_default_text="Recent ticks" />
        </span>
        <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground/80">
          {legend.win} · {legend.lose}
        </span>
      </div>
      {recent.length === 0 ? (
        <div className="flex h-14 items-center justify-center rounded-xl border border-dashed border-border/70 text-xs text-muted-foreground">
          <Localize i18n_default_text="Waiting for ticks..." />
        </div>
      ) : (
        <div className="flex gap-1.5 overflow-x-auto pb-0.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {recent.map((price, index) => {
            const digit = getLastDigit(price, pipSize);
            const { code, win } = getOutcome(digit, contractMode, selectedDigit);
            return (
              <div
                key={`${prices.length - index}-${price}`}
                className="flex shrink-0 flex-col items-center gap-1"
              >
                <span
                  className={cn(
                    'flex h-8 w-8 items-center justify-center rounded-full border text-sm font-bold tabular-nums sm:h-9 sm:w-9',
                    win
                      ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300'
                      : 'border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-300'
                  )}
                >
                  {digit}
                </span>
                <span
                  className={cn(
                    'rounded px-1 text-[9px] font-bold leading-4',
                    win
                      ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-300'
                      : 'bg-rose-500/20 text-rose-600 dark:text-rose-300'
                  )}
                >
                  {code}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
