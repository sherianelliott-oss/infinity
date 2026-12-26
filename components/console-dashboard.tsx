'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { AppNav } from '@/components/custom/app-nav';
import { LoginPromptDialog } from '@/components/custom/login-prompt-dialog';
import { SymbolSelector } from '@/components/custom/symbol-selector';
import { DigitGauge } from '@/components/dashboard/digit-gauge';
import { TickSequence } from '@/components/dashboard/tick-sequence';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useAppTranslations } from '@/components/custom/i18n-provider';
import { getLastDigit } from '@/lib/digit-stats';
import {
  coldestDigit,
  hottestDigit,
  overUnderSignal,
  paritySignal,
  windowDigitStats,
} from '@/lib/market-analysis';
import type {
  ActiveSymbol,
  AuthState,
  BuyResult,
  DurationLimits,
  ProposalInfo,
  Tick,
} from '@deriv/core';
import type {
  ClosedPosition,
  ContractMode,
  DigitStats,
  TradeType,
} from '@/lib/types';
import { cn } from '@/lib/utils';

const TRADE_TYPE_OPTIONS: { value: TradeType; label: string }[] = [
  { value: 'matches-differs', label: 'Matches / Differs' },
  { value: 'over-under', label: 'Over / Under' },
  { value: 'even-odd', label: 'Even / Odd' },
];

const CONTRACT_OPTIONS: Record<TradeType, { value: ContractMode; label: string }[]> = {
  'matches-differs': [
    { value: 'DIGITMATCH', label: 'Matches' },
    { value: 'DIGITDIFF', label: 'Differs' },
  ],
  'over-under': [
    { value: 'DIGITOVER', label: 'Over' },
    { value: 'DIGITUNDER', label: 'Under' },
  ],
  'even-odd': [
    { value: 'DIGITEVEN', label: 'Even' },
    { value: 'DIGITODD', label: 'Odd' },
  ],
};

type ScanKind = 'gen1' | 'gen2' | 'gen3' | 'differ';

/** Whether a tick digit would have won under the current prediction. */
function digitWins(digit: number, contractMode: ContractMode, target: number): boolean {
  switch (contractMode) {
    case 'DIGITMATCH':
      return digit === target;
    case 'DIGITDIFF':
      return digit !== target;
    case 'DIGITOVER':
      return digit > target;
    case 'DIGITUNDER':
      return digit < target;
    case 'DIGITEVEN':
      return digit % 2 === 0;
    case 'DIGITODD':
      return digit % 2 !== 0;
  }
}

const SCAN_TONES = {
  teal: 'border-[#37e6c4]/50 from-[#0f2f33]/80 to-[#0a1b22]/80 text-[#a9f7e8] hover:border-[#37e6c4] shadow-[0_0_24px_-12px_rgba(55,230,196,0.95)]',
  amber:
    'border-amber-300/60 from-[#2a2510]/80 to-[#1b1608]/80 text-amber-200 hover:border-amber-300 shadow-[0_0_24px_-12px_rgba(251,191,36,0.95)]',
} as const;

function ScanButton({
  tone,
  children,
  onClick,
  className,
  describedBy,
}: {
  tone: keyof typeof SCAN_TONES;
  children: React.ReactNode;
  onClick: () => void;
  className?: string;
  describedBy?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-describedby={describedBy}
      className={cn(
        'h-10 rounded-lg border bg-gradient-to-b px-3 text-[11px] font-semibold uppercase tracking-[0.14em] transition-colors',
        SCAN_TONES[tone],
        className
      )}
    >
      {children}
    </button>
  );
}

function StatBox({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-[74px] rounded-lg border border-white/10 bg-black/30 px-2.5 py-1.5 text-center">
      <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-slate-500">{label}</p>
      <p className="text-[15px] font-semibold tabular-nums text-white">{value}</p>
    </div>
  );
}

const inputClass =
  'h-10 w-full rounded-lg border border-white/10 bg-black/30 px-3 text-sm text-slate-100 outline-none transition-colors focus:border-[#37e6c4]/60 focus:ring-1 focus:ring-[#37e6c4]/30';

export interface ConsoleDashboardProps {
  authState: AuthState;
  onLogin: () => Promise<void>;
  onSignUp: () => Promise<void>;
  isConnected: boolean;
  symbols: ActiveSymbol[];
  activeSymbol: ActiveSymbol | null;
  selectSymbol: (symbol: string) => void;
  currentTick: Tick | null;
  lastDigit: number | null;
  digitStats: DigitStats;
  pipSize: number;
  prices: number[];
  tradeType: TradeType;
  setTradeType: (type: TradeType) => void;
  contractMode: ContractMode;
  setContractMode: (mode: ContractMode) => void;
  selectedDigit: number;
  setSelectedDigit: (digit: number) => void;
  stake: string;
  setStake: (value: string) => void;
  duration: number;
  setDuration: (value: number) => void;
  durationLimits: DurationLimits;
  proposal: ProposalInfo | null;
  isProposalLoading: boolean;
  onBuy: () => Promise<void>;
  isBuying: boolean;
  buyResult: BuyResult | null;
  buyError: string | null;
  clearBuyResult: () => void;
  closedPositions: ClosedPosition[];
}

/**
 * The Infinity AI console dashboard: market + trade-type row, Gen AI scan
 * buttons, the live tick panel (orb, digit ring, tick sequence) and the trade
 * console. Every value is live from the same Deriv feed and trading hook the
 * standard dashboard uses.
 */
export function ConsoleDashboard({
  authState,
  onLogin,
  onSignUp,
  isConnected,
  symbols,
  activeSymbol,
  selectSymbol,
  currentTick,
  lastDigit,
  digitStats,
  pipSize,
  prices,
  tradeType,
  setTradeType,
  contractMode,
  setContractMode,
  selectedDigit,
  setSelectedDigit,
  stake,
  setStake,
  duration,
  setDuration,
  durationLimits,
  proposal,
  isProposalLoading,
  onBuy,
  isBuying,
  buyResult,
  buyError,
  clearBuyResult,
  closedPositions,
}: ConsoleDashboardProps) {
  const { localize } = useAppTranslations();
  const [windowSize, setWindowSize] = useState(100);
  const [lastScan, setLastScan] = useState<ScanKind | null>(null);
  const [showLoginPrompt, setShowLoginPrompt] = useState(false);

  const effectiveWindow = Math.max(10, Math.min(1000, windowSize || 100));

  const stats = useMemo(
    () => windowDigitStats(prices, pipSize, effectiveWindow),
    [prices, pipSize, effectiveWindow]
  );
  const hot = hottestDigit(stats.percentages);
  const cold = coldestDigit(stats.percentages);
  const maxPct = Math.max(...stats.percentages);
  const lastDigits = useMemo(
    () => prices.slice(-20).map((price) => getLastDigit(price, pipSize)),
    [prices, pipSize]
  );

  // Session P/L: profit booked on the closed contracts loaded for this account.
  const sessionPl = useMemo(
    () => closedPositions.reduce((sum, position) => sum + (position.sell_price - position.buy_price), 0),
    [closedPositions]
  );

  // Purchase feedback — the standard dashboard's TradeControls owns these
  // toasts; this console renders its own trade panel, so it owns them here.
  useEffect(() => {
    if (!buyError) return;
    toast.error(localize('Purchase Failed'), { description: buyError });
    clearBuyResult();
  }, [buyError, clearBuyResult, localize]);
  useEffect(() => {
    if (!buyResult) return;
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
    clearBuyResult();
  }, [buyResult, clearBuyResult, localize]);

  const handleBuyClick = () => {
    if (authState === 'authenticating') return;
    if (authState !== 'authenticated') {
      setShowLoginPrompt(true);
      return;
    }
    void onBuy();
  };

  const runScan = (kind: ScanKind) => {
    setLastScan(kind);
    if (stats.totalTicks === 0) {
      toast.info('Waiting for live ticks', {
        description: 'The scan needs a few ticks before it can read the market.',
      });
      return;
    }
    if (kind === 'gen1') {
      const signal = overUnderSignal(stats.percentages);
      const side = signal.side === 'OVER' ? 'Over' : 'Under';
      setTradeType('over-under');
      setContractMode(signal.side === 'OVER' ? 'DIGITOVER' : 'DIGITUNDER');
      setSelectedDigit(signal.barrier);
      toast.success('Gen 1 AI scan', {
        description: `Loaded ${side} ${signal.barrier} into the trade console.`,
      });
      return;
    }
    if (kind === 'gen2') {
      const digit = coldestDigit(stats.percentages);
      setTradeType('matches-differs');
      setContractMode('DIGITDIFF');
      setSelectedDigit(digit);
      toast.success('Gen 2 AI scan', {
        description: `Loaded Differs ${digit} into the trade console.`,
      });
      return;
    }
    if (kind === 'gen3') {
      const parity = paritySignal(stats.percentages);
      setTradeType('even-odd');
      setContractMode(parity.leader === 'EVEN' ? 'DIGITEVEN' : 'DIGITODD');
      toast.success('Gen 3 AI scan', {
        description: `Loaded ${parity.leader === 'EVEN' ? 'Even' : 'Odd'} into the trade console.`,
      });
      return;
    }
    const digit = coldestDigit(stats.percentages);
    setTradeType('matches-differs');
    setContractMode('DIGITDIFF');
    setSelectedDigit(digit);
    toast.success('Best digit differ', {
      description: `Loaded Differs ${digit} into the trade console.`,
    });
  };

  const symbolName = activeSymbol
    ? activeSymbol.underlying_symbol_name ?? activeSymbol.underlying_symbol
    : 'Waiting for market';

  const contractLabel =
    CONTRACT_OPTIONS[tradeType].find((option) => option.value === contractMode)?.label ??
    contractMode;
  const needsDigit = contractMode !== 'DIGITEVEN' && contractMode !== 'DIGITODD';
  const predictionText = needsDigit ? `${contractLabel} ${selectedDigit}` : contractLabel;
  const predictionPhrase =
    contractMode === 'DIGITMATCH'
      ? `match ${selectedDigit}`
      : contractMode === 'DIGITDIFF'
        ? `differ from ${selectedDigit}`
        : contractMode === 'DIGITOVER'
          ? `be over ${selectedDigit}`
          : contractMode === 'DIGITUNDER'
            ? `be under ${selectedDigit}`
            : contractMode === 'DIGITEVEN'
              ? 'be even'
              : 'be odd';
  const stakeValue = parseFloat(stake);
  const payoutPct =
    proposal && stakeValue > 0 ? (proposal.payout / stakeValue) * 100 : null;

  return (
    <div className="relative min-h-dvh bg-[#07040d] text-slate-200 max-lg:h-dvh max-lg:overflow-y-auto">
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(900px_420px_at_12%_-8%,rgba(190,24,150,0.28),transparent),radial-gradient(760px_380px_at_88%_-4%,rgba(91,33,182,0.32),transparent),radial-gradient(600px_300px_at_50%_110%,rgba(20,184,166,0.12),transparent)]"
      />
      <div className="relative">
        <AppNav />
        <main className="mx-auto w-full max-w-6xl space-y-3 px-3 pb-10 pt-3 sm:px-4 sm:pt-4">
          {/* Market + trade type */}
          <div className="flex flex-wrap items-end gap-3">
            <div className="min-w-[180px] flex-1 sm:max-w-[260px]">
              <span className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                Market
              </span>
              <SymbolSelector
                variant="console"
                symbols={symbols}
                activeSymbol={activeSymbol}
                onSymbolChange={selectSymbol}
              />
            </div>
            <div className="min-w-[150px] flex-1 sm:max-w-[210px]">
              <span className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                Trade type
              </span>
              <Select
                value={tradeType}
                onValueChange={(value) => setTradeType(value as TradeType)}
              >
                <SelectTrigger
                  aria-label="Trade type"
                  className="h-10 rounded-lg border-white/10 bg-black/30 text-[13px] font-semibold text-slate-100 hover:border-[#37e6c4]/50 focus:ring-[#37e6c4]/30 focus:ring-offset-0"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="border-fuchsia-400/25 bg-[#140a1c] text-slate-100">
                  {TRADE_TYPE_OPTIONS.map((option) => (
                    <SelectItem
                      key={option.value}
                      value={option.value}
                      className="focus:bg-[#37e6c4]/15 focus:text-white"
                    >
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Gen AI scan row */}
          <div className="space-y-2">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <ScanButton tone="amber" onClick={() => runScan('gen1')}>
                Gen 1 AI Scan
              </ScanButton>
              <ScanButton tone="teal" onClick={() => runScan('gen2')}>
                Gen 2 AI Scan
              </ScanButton>
              <ScanButton tone="teal" onClick={() => runScan('gen3')}>
                Gen 3 AI Scan
              </ScanButton>
            </div>
            <div className="flex items-center gap-2">
              <div className="group relative flex-1 sm:max-w-[calc(33.333%-0.34rem)]">
                <ScanButton
                  tone="amber"
                  className="w-full"
                  onClick={() => runScan('differ')}
                  describedBy="best-digit-differ-hint"
                >
                  Best Digit Differ
                </ScanButton>
                <div
                  id="best-digit-differ-hint"
                  role="tooltip"
                  className="pointer-events-none absolute left-1/2 top-full z-30 mt-2 w-64 -translate-x-1/2 rounded-md border border-white/10 bg-white px-2.5 py-1.5 text-[11px] leading-snug text-slate-800 opacity-0 shadow-lg transition-opacity group-hover:opacity-100 group-focus-within:opacity-100"
                >
                  Hold until both digits of a band clear, then fire Over 1 or Under 8
                </div>
              </div>
              <button
                type="button"
                aria-label="Re-run last scan"
                title="Re-run last scan"
                onClick={() => runScan(lastScan ?? 'gen1')}
                className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-fuchsia-400/40 bg-[#140a1c] text-[#37e6c4] transition-colors hover:border-[#37e6c4] hover:text-[#8ff5e2]"
              >
                <RefreshCw className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Live tick panel */}
          <section className="rounded-2xl border border-fuchsia-400/25 bg-[#0b0714]/80 p-3 shadow-[0_0_60px_-30px_rgba(255,47,176,0.9)] backdrop-blur sm:p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-300">
                  Current tick · {symbolName}
                </p>
                <p className="mt-0.5 text-[10px] text-slate-500">Streaming live ticks</p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <StatBox label="Ticks" value={String(stats.totalTicks)} />
                <StatBox label="Last digit" value={lastDigit === null ? '—' : String(lastDigit)} />
              </div>
            </div>

            <div className="relative mx-auto my-2 grid h-24 w-full place-items-center">
              <div
                aria-hidden
                className="absolute h-24 w-24 rounded-full bg-[radial-gradient(circle,rgba(168,85,247,0.35),transparent_65%)] blur-md"
              />
              <div
                aria-hidden
                className="absolute h-20 w-20 rounded-full border border-fuchsia-400/30"
              />
              <div
                aria-hidden
                className="absolute h-16 w-16 animate-pulse rounded-full border border-[#37e6c4]/30"
              />
              <div className="relative grid h-14 w-14 place-items-center rounded-full border border-fuchsia-300/60 bg-[radial-gradient(circle_at_35%_30%,#c084fc,#7c3aed_45%,#2e1065_80%)] shadow-[0_0_28px_-2px_rgba(192,132,252,0.9)]">
                <span className="h-5 w-5 rounded-full bg-white/25 blur-[2px]" />
              </div>
            </div>

            <div className="flex flex-wrap items-end justify-between gap-3">
              <label className="block">
                <span className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                  Number of ticks
                </span>
                <input
                  type="number"
                  min={10}
                  max={1000}
                  step={10}
                  value={windowSize}
                  aria-label="Number of ticks"
                  onChange={(event) => {
                    const next = parseInt(event.target.value, 10);
                    if (!Number.isNaN(next)) setWindowSize(next);
                  }}
                  onBlur={() => setWindowSize(effectiveWindow)}
                  className="h-9 w-28 rounded-lg border border-white/10 bg-black/40 px-3 text-sm text-slate-100 outline-none focus:border-[#37e6c4]/60"
                />
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <div className="rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5">
                  <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                    Current tick
                  </p>
                  <p className="text-[13px] font-semibold tabular-nums text-white">
                    {currentTick ? currentTick.quote.toFixed(pipSize) : '—'}
                  </p>
                </div>
                <div
                  className={cn(
                    'rounded-lg border px-2.5 py-1.5',
                    sessionPl > 0
                      ? 'border-[#37e6c4]/40 bg-[#37e6c4]/10'
                      : sessionPl < 0
                        ? 'border-rose-400/40 bg-rose-400/10'
                        : 'border-white/10 bg-white/[0.03]'
                  )}
                >
                  <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                    Session P/L
                  </p>
                  <p
                    className={cn(
                      'text-[13px] font-semibold tabular-nums',
                      sessionPl > 0
                        ? 'text-[#8ff5e2]'
                        : sessionPl < 0
                          ? 'text-rose-300'
                          : 'text-white'
                    )}
                  >
                    {sessionPl >= 0 ? '+' : '-'}${Math.abs(sessionPl).toFixed(2)}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-5 place-items-center gap-x-1 gap-y-2 sm:mt-4 sm:gap-y-3">
              {stats.percentages.map((pct, digit) => (
                <DigitGauge
                  key={digit}
                  digit={digit}
                  percentage={pct}
                  maxPercentage={maxPct}
                  selected={digit === selectedDigit}
                  hottest={stats.totalTicks > 0 && digit === hot}
                  coldest={stats.totalTicks > 0 && digit === cold && hot !== cold}
                  onSelect={setSelectedDigit}
                />
              ))}
            </div>

            <TickSequence
              digits={lastDigits}
              isWin={(digit) => digitWins(digit, contractMode, selectedDigit)}
              caption={`${predictionText} · last 20`}
            />
          </section>

          {/* Trade console */}
          <section className="rounded-2xl border border-fuchsia-400/25 bg-[#0b0714]/80 p-3 shadow-[0_0_60px_-30px_rgba(255,47,176,0.9)] backdrop-blur sm:p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/5 pb-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-300">
                Trade console
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <Select
                  value={contractMode}
                  onValueChange={(value) => setContractMode(value as ContractMode)}
                >
                  <SelectTrigger
                    aria-label="Contract"
                    className="h-8 w-[112px] rounded-full border-[#37e6c4]/50 bg-[#37e6c4]/10 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8ff5e2] focus:ring-0 focus:ring-offset-0"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="border-fuchsia-400/25 bg-[#140a1c] text-slate-100">
                    {CONTRACT_OPTIONS[tradeType].map((option) => (
                      <SelectItem
                        key={option.value}
                        value={option.value}
                        className="focus:bg-[#37e6c4]/15 focus:text-white"
                      >
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-300">
                  {predictionText}
                </span>
              </div>
            </div>

            <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end">
              <label className="block">
                <span className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                  Stake (USD)
                </span>
                <input
                  id="stake"
                  type="number"
                  min={0}
                  step="0.01"
                  value={stake}
                  onChange={(event) => setStake(event.target.value)}
                  onKeyDown={(event) => {
                    if (['e', 'E', '+', '-'].includes(event.key)) event.preventDefault();
                  }}
                  className={inputClass}
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                  Ticks
                </span>
                <input
                  id="duration"
                  type="number"
                  min={durationLimits.min}
                  max={durationLimits.max}
                  step={1}
                  value={duration}
                  onChange={(event) => {
                    const next = parseInt(event.target.value, 10);
                    if (!Number.isNaN(next)) setDuration(next);
                  }}
                  className={inputClass}
                />
              </label>
              <div>
                <span className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                  Payout
                </span>
                <div className="flex h-10 items-center justify-between gap-2 rounded-lg border border-white/10 bg-black/30 px-3 text-sm text-slate-100">
                  {isProposalLoading ? (
                    <span className="h-4 w-20 animate-pulse rounded bg-white/10" />
                  ) : (
                    <span className="font-semibold tabular-nums">
                      {proposal ? `${proposal.payout.toFixed(2)} USD` : '—'}
                    </span>
                  )}
                  {payoutPct !== null && (
                    <span className="text-[11px] font-semibold text-[#37e6c4]">
                      {payoutPct.toFixed(0)}%
                    </span>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={handleBuyClick}
                disabled={!isConnected || !proposal || isBuying}
                className="h-10 rounded-lg border border-[#37e6c4]/60 bg-gradient-to-r from-[#37e6c4]/25 to-[#ff4fd8]/25 px-5 text-[12px] font-semibold uppercase tracking-[0.12em] text-white shadow-[0_0_24px_-10px_rgba(55,230,196,0.9)] transition-colors hover:from-[#37e6c4]/40 hover:to-[#ff4fd8]/40 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {isBuying
                  ? 'Purchasing…'
                  : proposal
                    ? `Buy @ ${proposal.askPrice.toFixed(2)} USD`
                    : 'Buy Contract'}
              </button>
            </div>

            <p className="mt-3 text-[11px] text-slate-400">
              Last digit of the price will{' '}
              <span className="font-semibold text-[#8ff5e2]">{predictionPhrase}</span>
            </p>
            {authState === 'authenticated' && (
              <Link
                href="/reports"
                className="mt-1 inline-block text-[11px] text-slate-400 underline-offset-2 hover:text-white hover:underline"
              >
                View your positions →
              </Link>
            )}
          </section>

          <p className="pt-1 text-center text-[11px] text-slate-600">
            Powered by <span className="font-semibold text-slate-400">Deriv</span>
          </p>
        </main>
      </div>

      <LoginPromptDialog
        open={showLoginPrompt}
        onOpenChange={setShowLoginPrompt}
        onLogin={onLogin}
        onSignUp={onSignUp}
      />
    </div>
  );
}
