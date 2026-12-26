'use client';

import { useEffect, useMemo, useState } from 'react';
import { Activity, Layers } from 'lucide-react';
import { toast } from 'sonner';
import { AppShell } from '@/components/custom/app-shell';
import { Chip, NeonButton, Panel, neonInputClass } from '@/components/custom/neon';
import { Analyzers } from '@/components/strategies/analyzers';
import { StrategyMatrix } from '@/components/strategies/strategy-matrix';
import { useDerivWSContext } from '@/components/custom/deriv-ws-provider';
import { useDigitsTrading } from '@/hooks/use-digits-trading';
import { getSymbolDisplayName } from '@/lib/active-symbols-display-names';
import { getLastDigit } from '@/lib/digit-stats';
import { resolveDigit, windowDigitStats } from '@/lib/market-analysis';
import {
  BUILT_IN_STRATEGIES,
  CONTRACT_LABELS,
  clearActiveStrategy,
  deleteLabStrategy,
  getActiveStrategyId,
  loadLabStrategies,
  setActiveStrategy,
} from '@/lib/strategies';
import type { Strategy } from '@/lib/strategies';
import { cn } from '@/lib/utils';

const WINDOW_OPTIONS = [100, 500, 1000];

export default function StrategiesPage() {
  const { ws, isConnected, isExhausted, auth } = useDerivWSContext();
  const trading = useDigitsTrading({
    ws,
    isConnected,
    isExhausted,
    isAuthenticated: !!auth.wsUrl,
    onAuthWSFailed: auth.logout,
  });

  const [windowSize, setWindowSize] = useState(100);
  const [labStrategies, setLabStrategies] = useState<Strategy[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [genAi, setGenAi] = useState(true);

  useEffect(() => {
    setLabStrategies(loadLabStrategies());
    setActiveId(getActiveStrategyId());
    try {
      setGenAi(window.localStorage.getItem('infinity:genai') !== 'false');
    } catch {
      // storage blocked — analyzers stay on
    }
  }, []);

  const stats = useMemo(
    () => windowDigitStats(trading.prices, trading.pipSize, windowSize),
    [trading.prices, trading.pipSize, windowSize]
  );

  const lastDigits = useMemo(
    () => trading.prices.slice(-24).map((price) => getLastDigit(price, trading.pipSize)),
    [trading.prices, trading.pipSize]
  );

  const strategies = useMemo(
    () => [...BUILT_IN_STRATEGIES, ...labStrategies],
    [labStrategies]
  );

  const symbolName = trading.activeSymbol
    ? getSymbolDisplayName(trading.activeSymbol.underlying_symbol)
    : 'Waiting for market';

  const handleApply = (strategy: Strategy) => {
    const digit = resolveDigit(strategy.digit, strategy.digitRule, stats.percentages);
    setActiveStrategy({ ...strategy, digit });
    setActiveId(strategy.id);
    const fires =
      strategy.contractMode === 'DIGITEVEN'
        ? 'Even'
        : strategy.contractMode === 'DIGITODD'
          ? 'Odd'
          : `${CONTRACT_LABELS[strategy.contractMode]} ${digit}`;
    toast.success(`${strategy.name} applied`, {
      description: `The dashboard now fires ${fires}.`,
    });
  };

  const handleClear = () => {
    clearActiveStrategy();
    setActiveId(null);
    toast.success('Applied strategy cleared');
  };

  const handleDelete = (strategy: Strategy) => {
    setLabStrategies(deleteLabStrategy(strategy.id));
    if (activeId === strategy.id) handleClear();
    toast.success(`${strategy.name} deleted`);
  };

  return (
    <AppShell
      title="Strategy Matrix"
      subtitle="Labelled models you can push straight into the dashboard execution panel."
      icon={<Layers className="h-5 w-5" />}
    >
      <Panel
        label="Digit frequency"
        icon={<Activity className="h-3.5 w-3.5" />}
        action={
          <span className="text-[10px] uppercase tracking-[0.12em] text-slate-500">
            {stats.totalTicks} ticks · observed only
          </span>
        }
      >
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
              Window
              <select
                value={windowSize}
                onChange={(event) => setWindowSize(Number(event.target.value))}
                aria-label="Digit frequency window"
                className={cn(neonInputClass, 'w-auto py-1.5 text-xs')}
              >
                {WINDOW_OPTIONS.map((option) => (
                  <option key={option} value={option} className="bg-[#140a1c]">
                    {option} ticks
                  </option>
                ))}
              </select>
            </label>
            <Chip tone="magenta">{symbolName}</Chip>
          </div>

          {genAi ? (
            <Analyzers stats={stats} lastDigits={lastDigits} />
          ) : (
            <p className="rounded-xl border border-dashed border-white/10 px-3 py-4 text-center text-xs text-slate-400">
              The Gen AI assistant is off. Turn it back on under Account › Gen AI & Appearance to
              see the live analyzers.
            </p>
          )}
        </div>
      </Panel>

      <Panel
        label="Strategy matrix"
        icon={<Layers className="h-3.5 w-3.5" />}
        action={
          activeId ? (
            <NeonButton onClick={handleClear}>Clear applied</NeonButton>
          ) : (
            <span className="text-[10px] uppercase tracking-[0.12em] text-slate-500">
              {strategies.length} models
            </span>
          )
        }
      >
        <StrategyMatrix
          strategies={strategies}
          activeId={activeId}
          onApply={handleApply}
          onDelete={handleDelete}
        />
        <p className="mt-3 text-[11px] leading-relaxed text-slate-500">
          Applying a model loads its contract and prediction into the dashboard trade controls. The
          win rates are the labelled figures the models ship with.
        </p>
      </Panel>
    </AppShell>
  );
}
