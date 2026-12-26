'use client';

import { useMemo, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Header } from '@/components/custom/header';
import { Footer } from '@/components/custom/footer';
import { ThemeToggle } from '@/components/custom/theme-toggle';
import { AppNav } from '@/components/custom/app-nav';
import { SymbolSelector } from '@/components/custom/symbol-selector';
import { useDerivWSContext } from '@/components/custom/deriv-ws-provider';
import { useLogoSrc } from '@/components/custom/logo-src-provider';
import { useDigitsTrading } from '@/hooks/use-digits-trading';
import { AreaChart } from '@/components/charts/area-chart';
import { BarChart } from '@/components/charts/bar-chart';
import { DonutChart } from '@/components/charts/donut-chart';
import { SplitBar } from '@/components/charts/split-bar';
import { DigitSequenceStrip } from '@/components/charts/digit-sequence-strip';
import { FrequencyHeatmap } from '@/components/charts/frequency-heatmap';
import { StatTile } from '@/components/charts/stat-tile';
import {
  analyzeDigits,
  digitColor,
  digitFrequencyTimeline,
  summarizeClosedPositions,
} from '@/lib/digit-analytics';
import { cn } from '@/lib/utils';

const WINDOW_OPTIONS = [100, 250, 500, 1000] as const;

const MOVEMENT_BUCKETS = ['0', '1', '2', '3', '4', '5-9', '10+'];

/** Bucket tick-to-tick movement, measured in pips, for the movement histogram. */
function movementHistogram(deltas: number[], pipSize: number): number[] {
  const scale = 10 ** pipSize;
  const counts = new Array(MOVEMENT_BUCKETS.length).fill(0);

  for (const delta of deltas) {
    const pips = Math.round(delta * scale);
    if (pips <= 0) counts[0]++;
    else if (pips <= 4) counts[pips]++;
    else if (pips <= 9) counts[5]++;
    else counts[6]++;
  }

  return counts;
}

export default function ChartsDashboardPage() {
  const logoSrc = useLogoSrc();
  const { ws, isConnected, isExhausted, auth } = useDerivWSContext();
  const { authState, accounts, activeAccount, login, signUp, logout, switchAccount } = auth;
  const trading = useDigitsTrading({
    ws,
    isConnected,
    isExhausted,
    isAuthenticated: !!auth.wsUrl,
    onAuthWSFailed: logout,
  });

  const [windowSize, setWindowSize] = useState<number>(250);

  const prices = useMemo(() => trading.prices.slice(-windowSize), [trading.prices, windowSize]);
  const analysis = useMemo(
    () => analyzeDigits(prices, trading.pipSize),
    [prices, trading.pipSize]
  );
  const timeline = useMemo(
    () => digitFrequencyTimeline(prices, trading.pipSize, 8),
    [prices, trading.pipSize]
  );
  const performance = useMemo(
    () => summarizeClosedPositions(trading.closedPositions),
    [trading.closedPositions]
  );
  const movement = useMemo(
    () => movementHistogram(analysis.deltas, trading.pipSize),
    [analysis.deltas, trading.pipSize]
  );

  const formatPrice = (value: number) => value.toFixed(trading.pipSize);
  const currency = activeAccount?.currency ?? 'USD';
  const isAuthenticated = authState === 'authenticated';

  const topDigit = analysis.totalTicks > 0
    ? analysis.percentages.indexOf(Math.max(...analysis.percentages))
    : null;
  const bottomDigit = analysis.totalTicks > 0
    ? analysis.percentages.indexOf(Math.min(...analysis.percentages))
    : null;

  const digitBars = analysis.percentages.map((percent, digit) => ({
    label: String(digit),
    value: percent,
    accent: digit === topDigit,
    hint: `Digit ${digit}: ${percent.toFixed(1)}% (${analysis.counts[digit]} of ${analysis.totalTicks} ticks)`,
  }));

  return (
    <main className="flex min-h-dvh flex-col bg-background">
      <Header
        authState={authState}
        accounts={accounts}
        activeAccount={activeAccount}
        onLogin={login}
        onSignUp={signUp}
        onLogout={logout}
        onSwitchAccount={switchAccount}
        logoSrc={logoSrc}
        actions={<ThemeToggle />}
      />

      <div className="mx-auto w-full max-w-7xl flex-1 px-3 pb-16 pt-3 sm:px-4 sm:pt-4">
        <AppNav className="mb-3" />

        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">Charts Lab</h2>
            <p className="text-sm text-muted-foreground">
              Live digit analytics for{' '}
              <span className="font-medium text-foreground">
                {trading.activeSymbol?.underlying_symbol ?? 'the market'}
              </span>{' '}
              · {analysis.totalTicks} ticks analysed
            </p>
          </div>
          <div className="flex items-center gap-1.5" role="group" aria-label="Tick window">
            {WINDOW_OPTIONS.map((option) => (
              <Button
                key={option}
                size="sm"
                variant={windowSize === option ? 'default' : 'outline'}
                className="h-8 px-3 text-xs"
                onClick={() => setWindowSize(option)}
              >
                {option}
              </Button>
            ))}
          </div>
        </div>

        {/* KPI row */}
        <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          <StatTile
            label="Price"
            value={trading.currentTick ? formatPrice(trading.currentTick.quote) : '—'}
            hint={trading.currentTick ? 'Live tick' : 'Connecting…'}
          />
          <StatTile
            label="Last digit"
            value={analysis.lastDigit === null ? '—' : String(analysis.lastDigit)}
            hint={
              analysis.currentStreak && analysis.currentStreak.length > 1
                ? `${analysis.currentStreak.length} in a row`
                : 'Latest tick'
            }
          />
          <StatTile
            label="Ticks analysed"
            value={String(analysis.totalTicks)}
            hint={`Window of ${windowSize}`}
          />
          <StatTile
            label="Window high / low"
            value={
              analysis.high === null || analysis.low === null
                ? '—'
                : `${formatPrice(analysis.high)} / ${formatPrice(analysis.low)}`
            }
            hint={analysis.range === null ? undefined : `Range ${formatPrice(analysis.range)}`}
          />
          <StatTile
            label="Average tick"
            value={analysis.average === null ? '—' : formatPrice(analysis.average)}
            hint="Mean price in window"
          />
          <StatTile
            label="Even / odd"
            value={`${analysis.totalTicks > 0 ? ((analysis.even / analysis.totalTicks) * 100).toFixed(0) : 0}% / ${analysis.totalTicks > 0 ? ((analysis.odd / analysis.totalTicks) * 100).toFixed(0) : 0}%`}
            hint="Split of last digits"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {/* Price chart */}
          <Card className="lg:col-span-2">
            <CardHeader className="p-4 pb-2">
              <CardTitle className="text-base">Tick price</CardTitle>
              <CardDescription>Last {analysis.totalTicks} ticks · dashed line is the mean</CardDescription>
            </CardHeader>
            <CardContent className="p-4 pt-0">
              <AreaChart
                values={prices}
                height={240}
                formatValue={formatPrice}
                showAverage
                ariaLabel="Tick price history"
                emptyMessage="Waiting for ticks…"
              />
            </CardContent>
          </Card>

          {/* Market picker */}
          <Card>
            <CardHeader className="p-4 pb-2">
              <CardTitle className="text-base">Market</CardTitle>
              <CardDescription>Switch the instrument feeding every chart</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 p-4 pt-0">
              <SymbolSelector
                symbols={trading.symbols}
                activeSymbol={trading.activeSymbol}
                onSymbolChange={trading.selectSymbol}
              />
              <div className="flex items-center justify-between rounded-md border border-border px-3 py-2">
                <span className="text-xs text-muted-foreground">Last digit</span>
                <span
                  className="flex h-9 w-9 items-center justify-center rounded-md font-mono text-lg font-semibold text-white"
                  style={{
                    backgroundColor:
                      analysis.lastDigit === null ? 'rgb(var(--muted))' : digitColor(analysis.lastDigit, 0.9),
                  }}
                >
                  {analysis.lastDigit ?? '—'}
                </span>
              </div>
              <div className="space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Most frequent</span>
                  <span className="font-mono text-foreground">
                    {topDigit === null ? '—' : `${topDigit} · ${analysis.percentages[topDigit].toFixed(1)}%`}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Least frequent</span>
                  <span className="font-mono text-foreground">
                    {bottomDigit === null
                      ? '—'
                      : `${bottomDigit} · ${analysis.percentages[bottomDigit].toFixed(1)}%`}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Rising / falling ticks</span>
                  <span className="font-mono text-foreground">
                    {analysis.up} / {analysis.down}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Digit distribution */}
          <Card className="lg:col-span-2">
            <CardHeader className="p-4 pb-2">
              <CardTitle className="text-base">Digit frequency</CardTitle>
              <CardDescription>Share of each last digit across the window</CardDescription>
            </CardHeader>
            <CardContent className="p-4 pt-0">
              <BarChart
                items={digitBars}
                height={200}
                formatValue={(value) => `${value.toFixed(1)}%`}
                emptyMessage="Waiting for ticks…"
              />
            </CardContent>
          </Card>

          {/* Even / odd */}
          <Card>
            <CardHeader className="p-4 pb-2">
              <CardTitle className="text-base">Even vs odd</CardTitle>
              <CardDescription>Contract split for Even/Odd</CardDescription>
            </CardHeader>
            <CardContent className="p-4 pt-0">
              <DonutChart
                segments={[
                  { label: 'Even', value: analysis.even, color: 'rgb(var(--chart-1))' },
                  { label: 'Odd', value: analysis.odd, color: 'rgb(var(--chart-2))' },
                ]}
                centerLabel={
                  analysis.totalTicks > 0
                    ? `${((analysis.even / analysis.totalTicks) * 100).toFixed(0)}%`
                    : '—'
                }
                centerSub="even"
                emptyMessage="Waiting for ticks…"
              />
            </CardContent>
          </Card>

          {/* Over / under */}
          <Card>
            <CardHeader className="p-4 pb-2">
              <CardTitle className="text-base">Over vs under</CardTitle>
              <CardDescription>Digits 5-9 against 0-4</CardDescription>
            </CardHeader>
            <CardContent className="p-4 pt-0">
              <SplitBar
                segments={[
                  { label: 'Over 4 (5-9)', value: analysis.over, color: 'rgb(var(--chart-2))' },
                  { label: 'Under 5 (0-4)', value: analysis.under, color: 'rgb(var(--chart-5))' },
                ]}
                emptyMessage="Waiting for ticks…"
              />
            </CardContent>
          </Card>

          {/* Rise / fall */}
          <Card>
            <CardHeader className="p-4 pb-2">
              <CardTitle className="text-base">Rise vs fall</CardTitle>
              <CardDescription>Ticks above or below the previous quote</CardDescription>
            </CardHeader>
            <CardContent className="p-4 pt-0">
              <SplitBar
                segments={[
                  { label: 'Rise', value: analysis.up, color: 'rgb(var(--buy-background))' },
                  { label: 'Fall', value: analysis.down, color: 'rgb(var(--sell-background))' },
                  ...(analysis.flat > 0
                    ? [{ label: 'Flat', value: analysis.flat, color: 'rgb(var(--muted-foreground))' }]
                    : []),
                ]}
                emptyMessage="Waiting for ticks…"
              />
            </CardContent>
          </Card>

          {/* Streaks */}
          <Card>
            <CardHeader className="p-4 pb-2">
              <CardTitle className="text-base">Streaks</CardTitle>
              <CardDescription>Repeated last digits in the window</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 p-4 pt-0 text-sm">
              <div className="flex items-center justify-between rounded-md border border-border px-3 py-2">
                <span className="text-muted-foreground">Current</span>
                <span className="font-mono">
                  {analysis.currentStreak
                    ? `digit ${analysis.currentStreak.digit} × ${analysis.currentStreak.length}`
                    : '—'}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-md border border-border px-3 py-2">
                <span className="text-muted-foreground">Longest</span>
                <span className="font-mono">
                  {analysis.longestStreak
                    ? `digit ${analysis.longestStreak.digit} × ${analysis.longestStreak.length}`
                    : '—'}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-md border border-border px-3 py-2">
                <span className="text-muted-foreground">Over 4</span>
                <span className="font-mono">
                  {analysis.totalTicks > 0
                    ? `${((analysis.over / analysis.totalTicks) * 100).toFixed(1)}%`
                    : '—'}
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Digit sequence */}
          <Card className="lg:col-span-3">
            <CardHeader className="p-4 pb-2">
              <CardTitle className="text-base">Digit sequence</CardTitle>
              <CardDescription>Colour-coded last digits, oldest to newest</CardDescription>
            </CardHeader>
            <CardContent className="p-4 pt-0">
              <DigitSequenceStrip digits={analysis.digits} max={160} emptyMessage="Waiting for ticks…" />
            </CardContent>
          </Card>

          {/* Frequency over time */}
          <Card className="lg:col-span-2">
            <CardHeader className="p-4 pb-2">
              <CardTitle className="text-base">Digit frequency over time</CardTitle>
              <CardDescription>Each row is a slice of ticks; darker cells are hotter digits</CardDescription>
            </CardHeader>
            <CardContent className="p-4 pt-0">
              <FrequencyHeatmap rows={timeline} emptyMessage="Collecting enough ticks…" />
            </CardContent>
          </Card>

          {/* Tick movement */}
          <Card>
            <CardHeader className="p-4 pb-2">
              <CardTitle className="text-base">Tick movement</CardTitle>
              <CardDescription>Size of each tick change, in pips</CardDescription>
            </CardHeader>
            <CardContent className="p-4 pt-0">
              <BarChart
                items={MOVEMENT_BUCKETS.map((label, index) => ({
                  label,
                  value: movement[index],
                  hint: `${label} pips: ${movement[index]} ticks`,
                }))}
                height={150}
                formatValue={(value) => String(Math.round(value))}
                emptyMessage="Waiting for ticks…"
              />
            </CardContent>
          </Card>

          {/* Trading performance */}
          <Card className="lg:col-span-2">
            <CardHeader className="p-4 pb-2">
              <CardTitle className="text-base">Cumulative profit / loss</CardTitle>
              <CardDescription>
                {isAuthenticated
                  ? 'Realised P/L across your last 50 closed contracts'
                  : 'Log in to chart your realised results'}
              </CardDescription>
            </CardHeader>
            <CardContent className="p-4 pt-0">
              {isAuthenticated ? (
                <AreaChart
                  values={performance.points.map((point) => point.value)}
                  height={200}
                  color={
                    performance.totalProfit >= 0
                      ? 'rgb(var(--buy-background))'
                      : 'rgb(var(--sell-background))'
                  }
                  formatValue={(value) => `${value.toFixed(2)}`}
                  emptyMessage="No closed contracts yet"
                  ariaLabel="Cumulative profit and loss"
                />
              ) : (
                <div className="flex h-[200px] flex-col items-center justify-center gap-3 rounded-md border border-dashed border-border text-center">
                  <p className="text-sm text-muted-foreground">
                    Your performance charts appear after you log in.
                  </p>
                  <Button size="sm" onClick={login}>
                    Log in
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Win rate */}
          <Card>
            <CardHeader className="p-4 pb-2">
              <CardTitle className="text-base">Win rate</CardTitle>
              <CardDescription>Closed contracts, newest first</CardDescription>
            </CardHeader>
            <CardContent className="p-4 pt-0">
              {isAuthenticated && performance.contracts > 0 ? (
                <div className="space-y-3">
                  <DonutChart
                    segments={[
                      { label: 'Wins', value: performance.wins, color: 'rgb(var(--buy-background))' },
                      { label: 'Losses', value: performance.losses, color: 'rgb(var(--sell-background))' },
                    ]}
                    centerLabel={`${performance.winRate.toFixed(0)}%`}
                    centerSub="wins"
                    size={132}
                  />
                  <div className="space-y-1.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Net P/L</span>
                      <span
                        className={cn(
                          'font-mono',
                          performance.totalProfit >= 0 ? 'text-buy-background' : 'text-sell-background'
                        )}
                      >
                        {performance.totalProfit.toFixed(2)} {currency}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Best / worst</span>
                      <span className="font-mono text-foreground">
                        {performance.best.toFixed(2)} / {performance.worst.toFixed(2)}
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex h-[200px] items-center justify-center rounded-md border border-dashed border-border text-center text-sm text-muted-foreground">
                  {isAuthenticated ? 'No closed contracts yet' : 'Log in to see your win rate'}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="py-3 text-center">
        <Footer />
      </div>
    </main>
  );
}
