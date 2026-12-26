'use client';

import { useEffect } from 'react';
import { toast } from 'sonner';
import Link from 'next/link';
import { Localize } from '@deriv-com/translations';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useAppTranslations } from '@/components/custom/i18n-provider';
import { RECOVERY_MULTIPLIERS, formatSignedMoney } from '@/lib/risk';
import type { StakeMode } from '@/lib/risk';
import type {
  ContractMode,
  TradeType,
  DurationLimits,
  ProposalInfo,
  BuyResult,
} from '../lib/types';

interface TradeControlsProps {
  tradeType: TradeType;
  contractMode: ContractMode;
  onContractModeChange: (mode: ContractMode) => void;
  selectedDigit: number;
  isConnected: boolean;
  stake: string;
  onStakeChange: (value: string) => void;
  duration: number;
  onDurationChange: (value: number) => void;
  durationLimits: DurationLimits;
  proposal: ProposalInfo | null;
  isProposalLoading: boolean;
  onBuy: () => void;
  isBuying: boolean;
  buyResult: BuyResult | null;
  buyError: string | null;
  onClearBuyResult: () => void;
  isAuthenticated?: boolean;
  // Strategy / risk controls (optional — omitted by the no-code control renderer)
  stakeMode?: StakeMode;
  onStakeModeChange?: (mode: StakeMode) => void;
  martingaleMultiplier?: number;
  onMartingaleMultiplierChange?: (value: number) => void;
  stakeBareMultiplier?: number;
  onStakeBareMultiplierChange?: (value: number) => void;
  takeProfit?: string;
  onTakeProfitChange?: (value: string) => void;
  stopLoss?: string;
  onStopLossChange?: (value: string) => void;
  effectiveStake?: number;
  sessionPnl?: number;
  riskBlocked?: boolean;
  onResetSessionPnl?: () => void;
  /**
   * Pins the Buy button above the footer (fixed) instead of inline. Driven by
   * the same useIsMobile state that picks the view's layout branch — a CSS
   * breakpoint here could disagree with the mounted branch during the
   * first-paint window, where useIsMobile is still false on every viewport.
   */
  isMobile?: boolean;
}

function getContractModeOptions(
  localize: (text: string) => string
): Record<TradeType, { value: ContractMode; label: string }[]> {
  return {
    'matches-differs': [
      { value: 'DIGITMATCH', label: localize('Matches') },
      { value: 'DIGITDIFF', label: localize('Differs') },
    ],
    'over-under': [
      { value: 'DIGITOVER', label: localize('Over') },
      { value: 'DIGITUNDER', label: localize('Under') },
    ],
    'even-odd': [
      { value: 'DIGITEVEN', label: localize('Even') },
      { value: 'DIGITODD', label: localize('Odd') },
    ],
  };
}

function getPredictionText(
  contractMode: ContractMode,
  localize: (text: string) => string
): string {
  switch (contractMode) {
    case 'DIGITMATCH':
      return localize('match');
    case 'DIGITDIFF':
      return localize('differ from');
    case 'DIGITOVER':
      return localize('be over');
    case 'DIGITUNDER':
      return localize('be under');
    case 'DIGITEVEN':
      return localize('be even');
    case 'DIGITODD':
      return localize('be odd');
  }
}

function showDigitInPrediction(contractMode: ContractMode): boolean {
  return contractMode !== 'DIGITEVEN' && contractMode !== 'DIGITODD';
}

export function TradeControls({
  tradeType,
  contractMode,
  onContractModeChange,
  selectedDigit,
  isConnected,
  stake,
  onStakeChange,
  duration,
  onDurationChange,
  durationLimits,
  proposal,
  isProposalLoading,
  onBuy,
  isBuying,
  buyResult,
  buyError,
  onClearBuyResult,
  isAuthenticated,
  isMobile,
  stakeMode = 'standard',
  onStakeModeChange,
  martingaleMultiplier = 2,
  onMartingaleMultiplierChange,
  stakeBareMultiplier = 2,
  onStakeBareMultiplierChange,
  takeProfit = '',
  onTakeProfitChange,
  stopLoss = '',
  onStopLossChange,
  effectiveStake,
  sessionPnl = 0,
  riskBlocked = false,
  onResetSessionPnl,
}: TradeControlsProps) {
  const { localize } = useAppTranslations();
  const showStrategy = !!onStakeModeChange && !!onMartingaleMultiplierChange;

  useEffect(() => {
    if (buyError) {
      toast.error(localize('Purchase Failed'), { description: buyError });
      onClearBuyResult();
    }
  }, [buyError, onClearBuyResult, localize]);

  useEffect(() => {
    if (buyResult) {
      toast.success(localize('Contract Purchased'), {
        description: localize(
          'Buy price: {{buyPrice}} USD | Payout: {{payout}} USD | Balance: {{balance}} USD',
          {
            buyPrice: buyResult.buyPrice.toFixed(2),
            payout: buyResult.payout.toFixed(2),
            balance: buyResult.balanceAfter.toFixed(2),
          }
        ),
      });
      onClearBuyResult();
    }
  }, [buyResult, onClearBuyResult, localize]);

  const modeOptions = getContractModeOptions(localize)[tradeType];

  return (
    <div className="space-y-2 sm:space-y-4">
      <ToggleGroup
        type="single"
        value={contractMode}
        onValueChange={value => {
          if (value) onContractModeChange(value as ContractMode);
        }}
        className="w-full gap-1 rounded-full border border-border/70 bg-muted/60 p-1"
      >
        {modeOptions.map(opt => (
          <ToggleGroupItem
            key={opt.value}
            value={opt.value}
            className="flex-1 rounded-full text-sm font-medium text-muted-foreground hover:text-foreground data-[state=on]:bg-gradient-to-r data-[state=on]:from-cyan-400 data-[state=on]:to-indigo-500 data-[state=on]:font-bold data-[state=on]:text-slate-950 data-[state=on]:shadow-[0_4px_20px_-6px_rgb(34_211_238/0.6)]"
          >
            {opt.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="stake" className="text-xs text-muted-foreground">
            <Localize i18n_default_text="Stake" />
          </Label>
          <Input
            id="stake"
            type="number"
            value={stake}
            onChange={e => onStakeChange(e.target.value)}
            onKeyDown={e => {
              if (['e', 'E', '+', '-'].includes(e.key)) e.preventDefault();
            }}
            min={0}
            step="0.01"
            labelRight="USD"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="duration" className="text-xs text-muted-foreground">
            <Localize i18n_default_text="Duration" />
          </Label>
          <Input
            id="duration"
            type="number"
            value={duration}
            onChange={e => {
              const val = parseInt(e.target.value, 10);
              if (!isNaN(val)) onDurationChange(val);
            }}
            min={durationLimits.min}
            max={durationLimits.max}
            step={1}
            labelRight={localize('Ticks')}
          />
        </div>
      </div>

      {showStrategy && (
        <div className="space-y-3 rounded-xl border border-border/70 bg-muted/30 p-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              <Localize i18n_default_text="Strategy" />
            </span>
            {effectiveStake !== undefined && (
              <span className="rounded-full border border-primary/25 bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary tabular-nums">
                {effectiveStake.toFixed(2)} USD
              </span>
            )}
          </div>

          {tradeType === 'matches-differs' && (
            <div className="space-y-1.5">
              <Label className="text-[11px] text-muted-foreground">
                <Localize i18n_default_text="Stake mode" />
              </Label>
              <div className="flex rounded-full border border-border/70 bg-muted/60 p-1">
                <button
                  type="button"
                  onClick={() => onStakeModeChange?.('standard')}
                  className={`flex-1 rounded-full px-2 py-1.5 text-xs font-medium transition-colors ${
                    stakeMode === 'standard'
                      ? 'bg-gradient-to-r from-cyan-400 to-indigo-500 font-bold text-slate-950'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <Localize i18n_default_text="Martingale" />
                </button>
                <button
                  type="button"
                  onClick={() => onStakeModeChange?.('stake-bare')}
                  className={`flex-1 rounded-full px-2 py-1.5 text-xs font-medium transition-colors ${
                    stakeMode === 'stake-bare'
                      ? 'bg-gradient-to-r from-cyan-400 to-indigo-500 font-bold text-slate-950'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <Localize i18n_default_text="Stake Bare" />
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="stake-multiplier" className="text-[11px] text-muted-foreground">
                {tradeType === 'matches-differs' && stakeMode === 'stake-bare' ? (
                  <Localize i18n_default_text="Stake Bare multiplier" />
                ) : (
                  <Localize i18n_default_text="Stake multiplier" />
                )}
              </Label>
              <select
                id="stake-multiplier"
                value={
                  tradeType === 'matches-differs' && stakeMode === 'stake-bare'
                    ? stakeBareMultiplier
                    : martingaleMultiplier
                }
                onChange={(e) => {
                  const value = Number(e.target.value);
                  if (tradeType === 'matches-differs' && stakeMode === 'stake-bare') {
                    onStakeBareMultiplierChange?.(value);
                  } else {
                    onMartingaleMultiplierChange?.(value);
                  }
                }}
                className="h-9 w-full rounded-lg border border-border/80 bg-background/90 px-2 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/25"
              >
                {RECOVERY_MULTIPLIERS.map((multiplier) => (
                  <option key={multiplier} value={multiplier}>
                    {multiplier}x
                  </option>
                ))}
              </select>
              <p className="text-[10px] text-muted-foreground">
                <Localize i18n_default_text="7x recovery cap" />
              </p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="take-profit" className="text-[11px] text-muted-foreground">
                <Localize i18n_default_text="Take Profit" />
              </Label>
              <Input
                id="take-profit"
                type="number"
                value={takeProfit}
                onChange={(e) => onTakeProfitChange?.(e.target.value)}
                placeholder="0.00"
                min={0}
                step="0.01"
                labelRight="USD"
                className="h-9 rounded-lg text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="stop-loss" className="text-[11px] text-muted-foreground">
                <Localize i18n_default_text="Stop Loss" />
              </Label>
              <Input
                id="stop-loss"
                type="number"
                value={stopLoss}
                onChange={(e) => onStopLossChange?.(e.target.value)}
                placeholder="0.00"
                min={0}
                step="0.01"
                labelRight="USD"
                className="h-9 rounded-lg text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <span className="text-[11px] text-muted-foreground">
                <Localize i18n_default_text="Session P/L" />
              </span>
              <div className="flex h-9 items-center justify-between rounded-lg border border-dashed border-border/80 bg-background/40 px-2 text-xs">
                <span
                  className={`font-semibold tabular-nums ${
                    sessionPnl >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {formatSignedMoney(sessionPnl)}
                </span>
                <button
                  type="button"
                  onClick={onResetSessionPnl}
                  className="text-[10px] uppercase tracking-wide text-muted-foreground underline-offset-2 hover:underline"
                >
                  <Localize i18n_default_text="Reset" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="space-y-2 rounded-xl border border-primary/25 bg-primary/5 p-3">
        <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          <Localize i18n_default_text="Prediction" />
        </p>
        <p className="text-xs sm:text-sm font-medium">
          <Localize i18n_default_text="Last digit of the price will" />{' '}
          <span className="text-primary font-bold">
            {getPredictionText(contractMode, localize)}
          </span>
          {showDigitInPrediction(contractMode) && (
            <>
              {' '}
              <span className="inline-flex w-5 h-5 rounded-full bg-primary text-primary-foreground items-center justify-center text-xs font-bold">
                {selectedDigit}
              </span>
            </>
          )}
        </p>
        {(proposal || isProposalLoading) && (
          <div className="flex items-center justify-between pt-1 border-t border-border">
            <span className="text-xs text-muted-foreground">
              <Localize i18n_default_text="Payout" />
            </span>
            {isProposalLoading ? (
              <Skeleton className="h-4 w-24" />
            ) : (
              <span className="text-sm font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                {proposal!.payout.toFixed(2)} USD
              </span>
            )}
          </div>
        )}
      </div>

      {riskBlocked && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-700 dark:text-amber-300">
          <Localize i18n_default_text="Risk guard active: session thresholds are reached. Adjust your strategy settings." />
        </div>
      )}

      {/* Buy button — fixed above footer on mobile, inline on desktop */}
      <div
        className={
          isMobile
            ? 'fixed bottom-[calc(env(safe-area-inset-bottom)+2.5rem)] left-3 right-3'
            : undefined
        }
      >
        <Button
          className="h-11 w-full rounded-xl bg-gradient-to-r from-cyan-400 to-indigo-500 px-6 text-base font-semibold text-slate-950 shadow-[0_8px_30px_-8px_rgb(34_211_238/0.65)] hover:brightness-110"
          disabled={!isConnected || !proposal || isBuying || riskBlocked}
          onClick={onBuy}
        >
          {riskBlocked
            ? localize('Risk guard active')
            : isBuying
              ? localize('Purchasing...')
              : proposal
                ? localize('Buy @ {{price}} USD', {
                    price: proposal.askPrice.toFixed(2),
                  })
                : localize('Buy Contract')}
        </Button>
      </div>

      {isAuthenticated && (
        <Button asChild variant="ghost" className="w-full text-sm text-primary/80 hover:text-primary">
          <Link href="/reports">
            <Localize i18n_default_text="View your positions →" />
          </Link>
        </Button>
      )}
    </div>
  );
}
