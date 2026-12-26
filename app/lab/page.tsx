'use client';

import { useEffect, useMemo, useState } from 'react';
import { Beaker, FlaskConical, Hash, Monitor, Save, SlidersHorizontal } from 'lucide-react';
import { toast } from 'sonner';
import { AppShell } from '@/components/custom/app-shell';
import {
  Chip,
  Field,
  NeonButton,
  NeonSwitch,
  Panel,
  PanelRow,
  neonInputClass,
} from '@/components/custom/neon';
import { DigitRing } from '@/components/lab/digit-ring';
import { useDerivWSContext } from '@/components/custom/deriv-ws-provider';
import { useDigitsTrading } from '@/hooks/use-digits-trading';
import { getSymbolDisplayName } from '@/lib/active-symbols-display-names';
import { coldestDigit, hottestDigit, winRateFor, windowDigitStats } from '@/lib/market-analysis';
import {
  CONTRACT_LABELS,
  contractFamilyLabel,
  defaultSetups,
  loadLabStrategies,
  saveLabStrategy,
  tradeTypeFor,
} from '@/lib/strategies';
import type { LabSetups, Strategy, StrategyTarget } from '@/lib/strategies';
import type { ContractMode } from '@/lib/types';
import { cn } from '@/lib/utils';

const CONTRACT_MODES: ContractMode[] = [
  'DIGITOVER',
  'DIGITUNDER',
  'DIGITMATCH',
  'DIGITDIFF',
  'DIGITEVEN',
  'DIGITODD',
];

const TARGETS: { id: StrategyTarget; label: string; available: boolean }[] = [
  { id: 'dashboard', label: 'Dashboard', available: true },
  { id: 'auto', label: 'Auto Trader', available: false },
  { id: 'bulk', label: 'Bulk Trader', available: false },
];

const RING_WINDOW = 500;

export default function LabPage() {
  const { ws, isConnected, isExhausted, auth } = useDerivWSContext();
  const trading = useDigitsTrading({
    ws,
    isConnected,
    isExhausted,
    isAuthenticated: !!auth.wsUrl,
    onAuthWSFailed: auth.logout,
  });

  const [strategyId, setStrategyId] = useState(() => `lab-${Date.now()}`);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [contractMode, setContractMode] = useState<ContractMode>('DIGITOVER');
  const [digit, setDigit] = useState(3);
  const [targets, setTargets] = useState<StrategyTarget[]>(['dashboard']);
  const [setups, setSetups] = useState<LabSetups>(defaultSetups);
  const [saved, setSaved] = useState<Strategy[]>([]);

  useEffect(() => {
    setSaved(loadLabStrategies());
  }, []);

  const stats = useMemo(
    () => windowDigitStats(trading.prices, trading.pipSize, RING_WINDOW),
    [trading.prices, trading.pipSize]
  );
  const hottest = hottestDigit(stats.percentages);
  const coldest = coldestDigit(stats.percentages);
  const observedRate = winRateFor(contractMode, digit, stats.percentages);

  const symbolName = trading.activeSymbol
    ? getSymbolDisplayName(trading.activeSymbol.underlying_symbol)
    : 'Waiting for market';

  const updateSetup = <K extends keyof LabSetups>(key: K, value: LabSetups[K]) => {
    setSetups((current) => ({ ...current, [key]: value }));
  };

  const toggleTarget = (id: StrategyTarget) => {
    setTargets((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id]
    );
  };

  const resetForm = () => {
    setStrategyId(`lab-${Date.now()}`);
    setName('');
    setDescription('');
    setContractMode('DIGITOVER');
    setDigit(3);
    setTargets(['dashboard']);
    setSetups(defaultSetups());
  };

  const loadStrategy = (strategy: Strategy) => {
    setStrategyId(strategy.id);
    setName(strategy.name);
    setDescription(strategy.description ?? '');
    setContractMode(strategy.contractMode);
    setDigit(strategy.digit);
    setTargets(strategy.targets ?? ['dashboard']);
    setSetups(strategy.setups ?? defaultSetups());
  };

  const handleSave = () => {
    const strategy: Strategy = {
      id: strategyId,
      name: name.trim() || 'Untitled strategy',
      badge: 'LAB',
      type: contractFamilyLabel(contractMode),
      market: symbolName,
      winRate: `${observedRate.toFixed(1)}%`,
      rule: description.trim() || 'Saved from the Strategy Lab.',
      tradeType: tradeTypeFor(contractMode),
      contractMode,
      digit,
      digitRule: setups.autoDigitRun ? 'coldest' : undefined,
      source: 'lab',
      targets,
      description: description.trim(),
      setups,
      savedAt: Date.now(),
    };
    setSaved(saveLabStrategy(strategy));
    toast.success(`${strategy.name} saved`, {
      description: 'It is now listed on the Strategy Matrix, ready to push to the dashboard.',
    });
  };

  return (
    <AppShell
      title="Strategy Lab"
      subtitle="Configure, label, backtest them on captured ticks, and score the win rate before trading."
      icon={<FlaskConical className="h-5 w-5" />}
    >
      <Panel
        label="Strategy"
        icon={<Beaker className="h-3.5 w-3.5" />}
        action={
          <div className="flex items-center gap-2">
            <Chip>{stats.totalTicks} ticks captured</Chip>
            <NeonButton tone="teal" onClick={resetForm}>
              + Add new
            </NeonButton>
          </div>
        }
      >
        <div className="space-y-3">
          <Field label="Strategy name">
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Custom Edge"
              aria-label="Strategy name"
              className={neonInputClass}
            />
          </Field>
          <Field label="Description">
            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="What this setup waits for and how it fires"
              aria-label="Strategy description"
              className={cn(neonInputClass, 'min-h-[64px] resize-y text-xs')}
            />
          </Field>
          <div>
            <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
              Contract
            </p>
            <div className="flex flex-wrap gap-1.5">
              {CONTRACT_MODES.map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setContractMode(mode)}
                  aria-pressed={contractMode === mode}
                  className={cn(
                    'rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] transition-colors',
                    contractMode === mode
                      ? 'border-[#37e6c4]/50 bg-[#37e6c4]/15 text-[#8ff5e2]'
                      : 'border-white/10 bg-white/[0.03] text-slate-400 hover:text-white'
                  )}
                >
                  {CONTRACT_LABELS[mode]}
                </button>
              ))}
            </div>
          </div>
        </div>
      </Panel>

      <Panel label="Use on" icon={<Monitor className="h-3.5 w-3.5" />}>
        <div className="flex flex-wrap gap-1.5">
          {TARGETS.map((target) => (
            <button
              key={target.id}
              type="button"
              disabled={!target.available}
              title={target.available ? undefined : 'Not available in this build'}
              onClick={() => toggleTarget(target.id)}
              aria-pressed={targets.includes(target.id)}
              className={cn(
                'rounded-full border px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] transition-colors disabled:cursor-not-allowed disabled:opacity-40',
                targets.includes(target.id) && target.available
                  ? 'border-[#37e6c4]/50 bg-[#37e6c4]/15 text-[#8ff5e2]'
                  : 'border-white/10 bg-white/[0.03] text-slate-400 hover:text-white'
              )}
            >
              {target.label}
            </button>
          ))}
        </div>
        <p className="mt-2 text-[11px] text-slate-500">
          Only the Dashboard execution panel exists in this build.
        </p>
      </Panel>

      <Panel label="Setups" icon={<SlidersHorizontal className="h-3.5 w-3.5" />}>
        <div className="space-y-2">
          <PanelRow
            title="Custom Ladder"
            subtitle="Raises the stake on the next leg after a loss."
            right={
              <NeonSwitch
                checked={setups.customLadder}
                onChange={(next) => updateSetup('customLadder', next)}
                label="Custom Ladder"
              />
            }
          />
          <PanelRow
            title="Custom Rules"
            subtitle="Only enters when the rule in the description fires."
            right={
              <NeonSwitch
                checked={setups.customRules}
                onChange={(next) => updateSetup('customRules', next)}
                label="Custom Rules"
              />
            }
          />
          <PanelRow
            title="Duo Legs"
            subtitle="Splits the stake across two legs on entry."
            right={
              <NeonSwitch
                checked={setups.duoLegs}
                onChange={(next) => updateSetup('duoLegs', next)}
                label="Duo Legs"
              />
            }
          />
          <div className="grid gap-2 sm:grid-cols-2">
            <PanelRow
              title="Take Profit"
              subtitle="Stops the run once the target is banked."
              right={
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={setups.takeProfitValue}
                    onChange={(event) => updateSetup('takeProfitValue', event.target.value)}
                    disabled={!setups.takeProfit}
                    aria-label="Take profit amount"
                    className={cn(neonInputClass, 'w-20 py-1 text-xs')}
                  />
                  <NeonSwitch
                    checked={setups.takeProfit}
                    onChange={(next) => updateSetup('takeProfit', next)}
                    label="Take Profit"
                  />
                </div>
              }
            />
            <PanelRow
              title="Stop Loss"
              subtitle="Halts the run once the floor is hit."
              right={
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={setups.stopLossValue}
                    onChange={(event) => updateSetup('stopLossValue', event.target.value)}
                    disabled={!setups.stopLoss}
                    aria-label="Stop loss amount"
                    className={cn(neonInputClass, 'w-20 py-1 text-xs')}
                  />
                  <NeonSwitch
                    checked={setups.stopLoss}
                    onChange={(next) => updateSetup('stopLoss', next)}
                    label="Stop Loss"
                  />
                </div>
              }
            />
          </div>
        </div>
      </Panel>

      <Panel
        label="Digits"
        icon={<Hash className="h-3.5 w-3.5" />}
        action={
          <div className="flex items-center gap-2">
            <span className="hidden text-[10px] uppercase tracking-[0.12em] text-slate-400 sm:block">
              Auto digit run · digit frequency
            </span>
            <NeonSwitch
              checked={setups.autoDigitRun}
              onChange={(next) => updateSetup('autoDigitRun', next)}
              label="Auto digit run"
            />
          </div>
        }
      >
        <div className="flex flex-wrap items-start justify-between gap-x-2 gap-y-3">
          {stats.percentages.map((percentage, index) => (
            <DigitRing
              key={index}
              digit={index}
              percentage={percentage}
              selected={digit === index}
              hottest={hottest === index}
              coldest={coldest === index}
              onSelect={setDigit}
            />
          ))}
        </div>
        <p className="mt-3 text-[11px] text-slate-500">
          {symbolName} · {stats.totalTicks} ticks ·{' '}
          {setups.autoDigitRun
            ? 'auto digit run fires the coldest digit on the ring when the strategy is applied.'
            : `selected digit ${digit} · observed win rate ${observedRate.toFixed(1)}%`}
        </p>
      </Panel>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <NeonButton tone="teal" onClick={handleSave} className="px-4 py-2 text-xs">
          <Save className="h-3.5 w-3.5" />
          Save strategy
        </NeonButton>
        <span className="text-[11px] text-slate-500">
          {saved.length} saved on this device · listed on the Strategy Matrix
        </span>
      </div>

      {saved.length > 0 && (
        <Panel label="Saved strategies">
          <div className="flex flex-wrap gap-1.5">
            {saved.map((strategy) => (
              <button
                key={strategy.id}
                type="button"
                onClick={() => loadStrategy(strategy)}
                className={cn(
                  'rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] transition-colors',
                  strategyId === strategy.id
                    ? 'border-[#ff4fd8]/50 bg-[#ff4fd8]/15 text-[#ffb0ec]'
                    : 'border-white/10 bg-white/[0.03] text-slate-400 hover:text-white'
                )}
              >
                {strategy.name}
              </button>
            ))}
          </div>
        </Panel>
      )}
    </AppShell>
  );
}
