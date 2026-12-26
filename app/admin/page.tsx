'use client';

import { useMemo } from 'react';
import { Localize } from '@deriv-com/translations';
import { Activity, ShieldCheck, Wifi, WifiOff } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { PageShell, LoginRequired } from '@/components/custom/page-shell';
import { useDerivWSContext } from '@/components/custom/deriv-ws-provider';
import { useAppTranslations } from '@/components/custom/i18n-provider';
import { useDigitsTrading } from '@/hooks/use-digits-trading';
import { formatSignedMoney } from '@/lib/risk';
import { cn } from '@/lib/utils';

const DIGIT_CONTRACT_TYPES = [
  'DIGITMATCH',
  'DIGITDIFF',
  'DIGITOVER',
  'DIGITUNDER',
  'DIGITEVEN',
  'DIGITODD',
] as const;

export default function AdminPage() {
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

  const currency = activeAccount?.currency ?? 'USD';

  const stats = useMemo(() => {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const startSec = Math.floor(startOfDay.getTime() / 1000);
    const today = trading.closedPositions.filter(
      (p) => p.sell_time >= startSec && DIGIT_CONTRACT_TYPES.includes(p.contract_type as (typeof DIGIT_CONTRACT_TYPES)[number])
    );
    const wins = today.filter((p) => p.sell_price > p.buy_price).length;
    const losses = today.filter((p) => p.sell_price <= p.buy_price).length;
    const pnl = today.reduce((sum, p) => sum + (p.sell_price - p.buy_price), 0);
    const byType = new Map<string, { trades: number; wins: number; pnl: number }>();
    today.forEach((p) => {
      const entry = byType.get(p.contract_type) ?? { trades: 0, wins: 0, pnl: 0 };
      entry.trades += 1;
      if (p.sell_price > p.buy_price) entry.wins += 1;
      entry.pnl += p.sell_price - p.buy_price;
      byType.set(p.contract_type, entry);
    });
    return {
      today,
      wins,
      losses,
      pnl,
      winRate: today.length > 0 ? Math.round((wins / today.length) * 100) : 0,
      byType: Array.from(byType.entries()).sort((a, b) => b[1].trades - a[1].trades),
    };
  }, [trading.closedPositions]);

  const derivEnv = process.env.NEXT_PUBLIC_DERIV_ENV === 'preview' ? 'Staging' : 'Live';
  const appId = process.env.NEXT_PUBLIC_DERIV_APP_ID ?? '';
  const maskedAppId = appId ? `${appId.slice(0, 4)}••••${appId.slice(-4)}` : 'Not set';

  return (
    <PageShell>
      <div className="mb-4 flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-indigo-500 text-slate-950 shadow-[0_6px_20px_-6px_rgb(34_211_238/0.7)]">
          <ShieldCheck className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground">
            <Localize i18n_default_text="Admin Panel" />
          </h1>
          <p className="text-sm text-muted-foreground">
            <Localize i18n_default_text="Live Deriv connection, session performance and risk guard status." />
          </p>
        </div>
      </div>

      {authState !== 'authenticated' ? (
        <LoginRequired feature={localize('Admin Panel')} />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_340px]">
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <StatTile
                label={localize('Session P/L')}
                value={formatSignedMoney(stats.pnl, currency)}
                tone={stats.pnl >= 0 ? 'positive' : 'negative'}
              />
              <StatTile
                label={localize('Closed trades')}
                value={String(stats.today.length)}
              />
              <StatTile
                label={localize('Win rate')}
                value={`${stats.winRate}%`}
                tone={stats.winRate >= 50 ? 'positive' : 'neutral'}
              />
              <StatTile
                label={localize('Open positions')}
                value={String(trading.openPositions.length)}
              />
            </div>

            <Card className="infinity-card rounded-2xl border-border/70 bg-card/80 backdrop-blur">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Activity className="h-4 w-4 text-primary" />
                  <Localize i18n_default_text="Performance by contract type (today)" />
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-2">
                {stats.byType.length === 0 ? (
                  <p className="py-4 text-center text-sm text-muted-foreground">
                    <Localize i18n_default_text="No closed digit trades yet today." />
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="text-xs text-muted-foreground">
                        <tr>
                          <th className="py-2 text-left font-medium">
                            <Localize i18n_default_text="Contract" />
                          </th>
                          <th className="py-2 text-right font-medium">
                            <Localize i18n_default_text="Trades" />
                          </th>
                          <th className="py-2 text-right font-medium">
                            <Localize i18n_default_text="Wins" />
                          </th>
                          <th className="py-2 text-right font-medium">
                            <Localize i18n_default_text="P/L" />
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {stats.byType.map(([type, entry]) => (
                          <tr key={type} className="border-t border-border/50">
                            <td className="py-2 font-medium text-foreground">{type}</td>
                            <td className="py-2 text-right tabular-nums text-muted-foreground">
                              {entry.trades}
                            </td>
                            <td className="py-2 text-right tabular-nums text-muted-foreground">
                              {entry.wins}
                            </td>
                            <td
                              className={cn(
                                'py-2 text-right font-semibold tabular-nums',
                                entry.pnl >= 0
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : 'text-rose-600 dark:text-rose-400'
                              )}
                            >
                              {formatSignedMoney(entry.pnl, currency)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="infinity-card rounded-2xl border-border/70 bg-card/80 backdrop-blur">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">
                  <Localize i18n_default_text="Recent closed trades" />
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-2">
                {stats.today.length === 0 ? (
                  <p className="py-4 text-center text-sm text-muted-foreground">
                    <Localize i18n_default_text="No closed digit trades yet today." />
                  </p>
                ) : (
                  <div className="flex flex-col gap-1.5">
                    {stats.today
                      .slice()
                      .sort((a, b) => b.sell_time - a.sell_time)
                      .slice(0, 6)
                      .map((p) => {
                        const profit = p.sell_price - p.buy_price;
                        return (
                          <div
                            key={p.contract_id}
                            className="flex items-center justify-between rounded-lg border border-border/60 bg-muted/20 px-3 py-2 text-xs"
                          >
                            <div className="min-w-0">
                              <p className="font-medium text-foreground">{p.contract_type}</p>
                              <p className="truncate text-muted-foreground">{p.underlying_symbol}</p>
                            </div>
                            <span
                              className={cn(
                                'font-semibold tabular-nums',
                                profit >= 0
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : 'text-rose-600 dark:text-rose-400'
                              )}
                            >
                              {formatSignedMoney(profit, currency)}
                            </span>
                          </div>
                        );
                      })}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="space-y-4">
            <Card className="infinity-card rounded-2xl border-border/70 bg-card/80 backdrop-blur">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">
                  <Localize i18n_default_text="Deriv connection" />
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5 pt-2 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">
                    <Localize i18n_default_text="Market data" />
                  </span>
                  <span
                    className={cn(
                      'inline-flex items-center gap-1.5 text-xs font-semibold',
                      isConnected
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    )}
                  >
                    {isConnected ? (
                      <Wifi className="h-3.5 w-3.5" />
                    ) : (
                      <WifiOff className="h-3.5 w-3.5" />
                    )}
                    {isConnected ? 'Connected' : 'Disconnected'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">
                    <Localize i18n_default_text="Endpoint" />
                  </span>
                  <span className="text-xs font-medium text-foreground">Deriv {derivEnv}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">
                    <Localize i18n_default_text="App ID" />
                  </span>
                  <span className="text-xs font-medium tabular-nums text-foreground">{maskedAppId}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">
                    <Localize i18n_default_text="Active account" />
                  </span>
                  <span className="text-xs font-medium text-foreground">
                    {activeAccount?.account_id ?? '—'}
                  </span>
                </div>
              </CardContent>
            </Card>

            <Card className="infinity-card rounded-2xl border-border/70 bg-card/80 backdrop-blur">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">
                    <Localize i18n_default_text="Risk guard" />
                  </CardTitle>
                  <Badge
                    variant="outline"
                    className={
                      trading.riskBlocked
                        ? 'border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-400'
                        : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                    }
                  >
                    {trading.riskBlocked ? localize('Active') : localize('Clear')}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-2.5 pt-2 text-sm">
                <Row
                  label={localize('Stake mode')}
                  value={
                    trading.tradeType === 'matches-differs' && trading.stakeMode === 'stake-bare'
                      ? localize('Stake Bare')
                      : localize('Martingale')
                  }
                />
                <Row
                  label={localize('Stake multiplier')}
                  value={`${
                    trading.tradeType === 'matches-differs' && trading.stakeMode === 'stake-bare'
                      ? trading.stakeBareMultiplier
                      : trading.martingaleMultiplier
                  }x`}
                />
                <Row
                  label={localize('Take Profit')}
                  value={trading.takeProfit ? `${trading.takeProfit} ${currency}` : '—'}
                />
                <Row
                  label={localize('Stop Loss')}
                  value={trading.stopLoss ? `${trading.stopLoss} ${currency}` : '—'}
                />
                <Row
                  label={localize('Session P/L')}
                  value={formatSignedMoney(trading.sessionPnl, currency)}
                />
                <Button
                  variant="outline"
                  className="mt-1 h-9 w-full rounded-xl border-border/70 bg-card/60 text-xs"
                  onClick={trading.resetSessionPnl}
                >
                  <Localize i18n_default_text="Reset session P/L" />
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </PageShell>
  );
}

function StatTile({
  label,
  value,
  tone = 'neutral',
}: {
  label: string;
  value: string;
  tone?: 'positive' | 'negative' | 'neutral';
}) {
  return (
    <div className="infinity-card rounded-2xl border border-border/70 bg-card/80 px-3 py-3 backdrop-blur">
      <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p
        className={cn(
          'mt-1 text-lg font-bold tabular-nums',
          tone === 'positive'
            ? 'text-emerald-600 dark:text-emerald-400'
            : tone === 'negative'
              ? 'text-rose-600 dark:text-rose-400'
              : 'text-foreground'
        )}
      >
        {value}
      </p>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-xs font-medium tabular-nums text-foreground">{value}</span>
    </div>
  );
}
