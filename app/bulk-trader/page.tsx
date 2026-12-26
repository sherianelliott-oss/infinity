'use client';

import { useState } from 'react';
import { Localize } from '@deriv-com/translations';
import { Bot, Play, RotateCcw, Square } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { PageShell, LoginRequired } from '@/components/custom/page-shell';
import { useDerivWSContext } from '@/components/custom/deriv-ws-provider';
import { useAppTranslations } from '@/components/custom/i18n-provider';
import { TradeTypeChips } from '@/components/custom/trade-type-chips';
import { SymbolSelector } from '@/components/custom/symbol-selector';
import { CurrentTickDisplay } from '@/components/current-tick-display';
import { DigitStatsBar } from '@/components/digit-stats-bar';
import { useDigitsTrading } from '@/hooks/use-digits-trading';
import { useBulkTrader } from '@/hooks/use-bulk-trader';
import { RECOVERY_MULTIPLIERS, formatSignedMoney } from '@/lib/risk';
import type { ContractMode, TradeType } from '@/lib/types';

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

export default function BulkTraderPage() {
  const { localize } = useAppTranslations();
  const { ws, isConnected, isExhausted, auth } = useDerivWSContext();
  const { authState, activeAccount, logout } = auth;
  const trading = useDigitsTrading({
    ws,
    isConnected,
    isExhausted,
    isAuthenticated: !!auth.wsUrl,
    onAuthWSFailed: logout,
  });
  const bulk = useBulkTrader({
    ws,
    isConnected,
    isAuthenticated: authState === 'authenticated',
  });

  const [multiplier, setMultiplier] = useState(2);
  const [tradeCount, setTradeCount] = useState('10');
  const [takeProfit, setTakeProfit] = useState('');
  const [stopLoss, setStopLoss] = useState('');

  const tradeTypeOptions: { value: TradeType; label: string }[] = [
    { value: 'matches-differs', label: localize('Matches/Differs') },
    { value: 'over-under', label: localize('Over/Under') },
    { value: 'even-odd', label: localize('Even/Odd') },
  ];
  const modeOptions = getContractModeOptions(localize)[trading.tradeType];
  const showDigit = trading.tradeType !== 'even-odd';
  const totalTrades = Math.max(0, parseInt(tradeCount, 10) || 0);

  const handleStart = () => {
    if (!trading.activeSymbol) return;
    bulk.start({
      symbol: trading.activeSymbol.underlying_symbol,
      contractType: trading.contractMode,
      digit: trading.selectedDigit,
      baseStake: parseFloat(trading.stake) || 0,
      duration: trading.duration,
      multiplier,
      tradeCount: totalTrades,
      takeProfit: parseFloat(takeProfit) || 0,
      stopLoss: parseFloat(stopLoss) || 0,
      currency: activeAccount?.currency ?? 'USD',
    });
  };

  const statusLabel: Record<string, string> = {
    idle: localize('Ready'),
    running: localize('Running'),
    finished: localize('Finished'),
    stopped: localize('Stopped'),
    error: localize('Error'),
  };

  return (
    <PageShell>
      <div className="mb-4 flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-indigo-500 text-slate-950 shadow-[0_6px_20px_-6px_rgb(34_211_238/0.7)]">
          <Bot className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground">
            <Localize i18n_default_text="Bulk Trader" />
          </h1>
          <p className="text-sm text-muted-foreground">
            <Localize i18n_default_text="Automate a batch of digit trades with Martingale recovery and profit guards." />
          </p>
        </div>
      </div>

      {authState !== 'authenticated' ? (
        <LoginRequired feature={localize('Bulk Trader')} />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_420px]">
          {/* Market & contract */}
          <Card className="infinity-card rounded-2xl border-border/70 bg-card/80 backdrop-blur">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">
                <Localize i18n_default_text="Market & contract" />
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4 pt-2">
              <SymbolSelector
                symbols={trading.symbols}
                activeSymbol={trading.activeSymbol}
                onSymbolChange={trading.selectSymbol}
              />
              <div className="flex items-center justify-center min-h-24">
                <CurrentTickDisplay
                  tick={trading.currentTick}
                  lastDigit={trading.lastDigit}
                  activeSymbol={trading.activeSymbol}
                  pipSize={trading.pipSize}
                />
              </div>
              <TradeTypeChips
                value={trading.tradeType}
                options={tradeTypeOptions}
                onValueChange={trading.setTradeType}
              />
              <ToggleGroup
                type="single"
                value={trading.contractMode}
                onValueChange={(value) => {
                  if (value) trading.setContractMode(value as ContractMode);
                }}
                className="w-full gap-1 rounded-full border border-border/70 bg-muted/60 p-1"
              >
                {modeOptions.map((opt) => (
                  <ToggleGroupItem
                    key={opt.value}
                    value={opt.value}
                    className="flex-1 rounded-full text-sm font-medium text-muted-foreground data-[state=on]:bg-gradient-to-r data-[state=on]:from-cyan-400 data-[state=on]:to-indigo-500 data-[state=on]:font-bold data-[state=on]:text-slate-950"
                  >
                    {opt.label}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
              {showDigit && (
                <DigitStatsBar
                  digitStats={trading.digitStats}
                  selectedDigit={trading.selectedDigit}
                  onDigitSelect={trading.setSelectedDigit}
                />
              )}
            </CardContent>
          </Card>

          {/* Automation settings */}
          <Card className="infinity-card rounded-2xl border-border/70 bg-card/80 backdrop-blur">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">
                  <Localize i18n_default_text="Automation" />
                </CardTitle>
                <Badge
                  variant="outline"
                  className={
                    bulk.status === 'running'
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                      : bulk.status === 'error'
                        ? 'border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-400'
                        : 'border-border/70 text-muted-foreground'
                  }
                >
                  {statusLabel[bulk.status]}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-3 pt-2">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="bulk-stake" className="text-xs text-muted-foreground">
                    <Localize i18n_default_text="Base stake" />
                  </Label>
                  <Input
                    id="bulk-stake"
                    type="number"
                    min={0}
                    step="0.01"
                    value={trading.stake}
                    onChange={(e) => trading.setStake(e.target.value)}
                    disabled={bulk.isRunning}
                    labelRight={activeAccount?.currency ?? 'USD'}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="bulk-duration" className="text-xs text-muted-foreground">
                    <Localize i18n_default_text="Duration" />
                  </Label>
                  <Input
                    id="bulk-duration"
                    type="number"
                    min={trading.durationLimits.min}
                    max={trading.durationLimits.max}
                    step={1}
                    value={trading.duration}
                    onChange={(e) => {
                      const value = parseInt(e.target.value, 10);
                      if (!Number.isNaN(value)) trading.setDuration(value);
                    }}
                    disabled={bulk.isRunning}
                    labelRight={localize('Ticks')}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="bulk-multiplier" className="text-xs text-muted-foreground">
                    <Localize i18n_default_text="Stake multiplier" />
                  </Label>
                  <select
                    id="bulk-multiplier"
                    value={multiplier}
                    onChange={(e) => setMultiplier(Number(e.target.value))}
                    disabled={bulk.isRunning}
                    className="h-10 w-full rounded-lg border border-border/80 bg-background/90 px-2 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/25"
                  >
                    {RECOVERY_MULTIPLIERS.map((value) => (
                      <option key={value} value={value}>
                        {value}x
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="bulk-count" className="text-xs text-muted-foreground">
                    <Localize i18n_default_text="Number of trades" />
                  </Label>
                  <Input
                    id="bulk-count"
                    type="number"
                    min={1}
                    step={1}
                    value={tradeCount}
                    onChange={(e) => setTradeCount(e.target.value)}
                    disabled={bulk.isRunning}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="bulk-tp" className="text-xs text-muted-foreground">
                    <Localize i18n_default_text="Take Profit" />
                  </Label>
                  <Input
                    id="bulk-tp"
                    type="number"
                    min={0}
                    step="0.01"
                    placeholder="0.00"
                    value={takeProfit}
                    onChange={(e) => setTakeProfit(e.target.value)}
                    disabled={bulk.isRunning}
                    labelRight={activeAccount?.currency ?? 'USD'}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="bulk-sl" className="text-xs text-muted-foreground">
                    <Localize i18n_default_text="Stop Loss" />
                  </Label>
                  <Input
                    id="bulk-sl"
                    type="number"
                    min={0}
                    step="0.01"
                    placeholder="0.00"
                    value={stopLoss}
                    onChange={(e) => setStopLoss(e.target.value)}
                    disabled={bulk.isRunning}
                    labelRight={activeAccount?.currency ?? 'USD'}
                  />
                </div>
              </div>

              <div className="rounded-xl border border-border/70 bg-muted/30 p-3 text-xs">
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div>
                    <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                      <Localize i18n_default_text="Trades" />
                    </p>
                    <p className="font-bold tabular-nums text-foreground">
                      {bulk.completed}/{totalTrades || 0}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                      <Localize i18n_default_text="W / L" />
                    </p>
                    <p className="font-bold tabular-nums text-foreground">
                      <span className="text-emerald-600 dark:text-emerald-400">{bulk.wins}</span>
                      {' / '}
                      <span className="text-rose-600 dark:text-rose-400">{bulk.losses}</span>
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                      <Localize i18n_default_text="Run P/L" />
                    </p>
                    <p
                      className={`font-bold tabular-nums ${
                        bulk.pnl >= 0
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {formatSignedMoney(bulk.pnl, activeAccount?.currency ?? 'USD')}
                    </p>
                  </div>
                </div>
                {bulk.isRunning && (
                  <p className="mt-2 text-center text-[11px] text-muted-foreground">
                    <Localize i18n_default_text="Next stake:" />{' '}
                    <span className="font-semibold text-foreground tabular-nums">
                      {bulk.currentStake.toFixed(2)} {activeAccount?.currency ?? 'USD'}
                    </span>
                  </p>
                )}
              </div>

              {bulk.stopReason && !bulk.isRunning && (
                <p className="text-xs text-muted-foreground">
                  {bulk.stopReason}
                </p>
              )}
              {bulk.error && (
                <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-600 dark:text-rose-400">
                  {bulk.error}
                </p>
              )}

              <div className="flex gap-2">
                {bulk.isRunning ? (
                  <Button
                    className="h-11 flex-1 rounded-xl bg-rose-500 font-semibold text-white hover:bg-rose-600"
                    onClick={bulk.stop}
                  >
                    <Square className="mr-1.5 h-4 w-4" />
                    <Localize i18n_default_text="Stop" />
                  </Button>
                ) : (
                  <Button
                    className="h-11 flex-1 rounded-xl bg-gradient-to-r from-cyan-400 to-indigo-500 font-semibold text-slate-950 shadow-[0_8px_30px_-8px_rgb(34_211_238/0.65)] hover:brightness-110"
                    onClick={handleStart}
                    disabled={!isConnected || !trading.activeSymbol}
                  >
                    <Play className="mr-1.5 h-4 w-4" />
                    <Localize i18n_default_text="Start Bulk Trader" />
                  </Button>
                )}
                <Button
                  variant="outline"
                  className="h-11 rounded-xl border-border/70 bg-card/60"
                  onClick={bulk.reset}
                  disabled={bulk.isRunning}
                  aria-label={localize('Reset')}
                >
                  <RotateCcw className="h-4 w-4" />
                </Button>
              </div>

              {bulk.logs.length > 0 && (
                <div className="max-h-52 overflow-y-auto rounded-xl border border-border/70">
                  <table className="w-full text-xs">
                    <thead className="sticky top-0 bg-muted/60 text-muted-foreground">
                      <tr>
                        <th className="px-2 py-1.5 text-left font-medium">#</th>
                        <th className="px-2 py-1.5 text-right font-medium">
                          <Localize i18n_default_text="Stake" />
                        </th>
                        <th className="px-2 py-1.5 text-right font-medium">
                          <Localize i18n_default_text="Profit" />
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {bulk.logs.map((entry) => (
                        <tr key={`${entry.contractId}-${entry.index}`} className="border-t border-border/50">
                          <td className="px-2 py-1.5 tabular-nums text-muted-foreground">{entry.index}</td>
                          <td className="px-2 py-1.5 text-right tabular-nums text-foreground">
                            {entry.stake.toFixed(2)}
                          </td>
                          <td
                            className={`px-2 py-1.5 text-right font-semibold tabular-nums ${
                              entry.profit >= 0
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-rose-600 dark:text-rose-400'
                            }`}
                          >
                            {formatSignedMoney(entry.profit, activeAccount?.currency ?? 'USD')}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </PageShell>
  );
}
