'use client';

import { useState } from 'react';
import { Localize } from '@deriv-com/translations';
import { CheckCircle2, ExternalLink, LogOut, Users, Wifi, WifiOff } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { PageShell, LoginRequired } from '@/components/custom/page-shell';
import { useDerivWSContext } from '@/components/custom/deriv-ws-provider';
import { useAppTranslations } from '@/components/custom/i18n-provider';
import { cn } from '@/lib/utils';

function formatMoney(value: string, currency: string, locale: string): string {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return `${value} ${currency}`;
  return `${amount.toLocaleString(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} ${currency}`;
}

export default function AccountManagementPage() {
  const { localize } = useAppTranslations();
  const { auth, isConnected } = useDerivWSContext();
  const { authState, accounts, activeAccount, activeAccountId, switchAccount, logout, error } = auth;
  const [switchingId, setSwitchingId] = useState<string | null>(null);

  const derivEnv = process.env.NEXT_PUBLIC_DERIV_ENV === 'preview' ? 'Staging' : 'Live';
  const appId = process.env.NEXT_PUBLIC_DERIV_APP_ID ?? '';
  const maskedAppId = appId ? `${appId.slice(0, 4)}••••${appId.slice(-4)}` : 'Not set';

  const handleSwitch = async (accountId: string) => {
    setSwitchingId(accountId);
    try {
      await switchAccount(accountId);
    } finally {
      setSwitchingId(null);
    }
  };

  return (
    <PageShell>
      <div className="mb-4 flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-indigo-500 text-slate-950 shadow-[0_6px_20px_-6px_rgb(34_211_238/0.7)]">
          <Users className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground">
            <Localize i18n_default_text="Account Management" />
          </h1>
          <p className="text-sm text-muted-foreground">
            <Localize i18n_default_text="Switch between your Deriv accounts and check the live connection." />
          </p>
        </div>
      </div>

      {authState !== 'authenticated' ? (
        <div className="space-y-4">
          <LoginRequired feature={localize('Account Management')} />
          <ConnectionCard
            isConnected={isConnected}
            derivEnv={derivEnv}
            maskedAppId={maskedAppId}
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_340px]">
          <Card className="infinity-card rounded-2xl border-border/70 bg-card/80 backdrop-blur">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">
                <Localize i18n_default_text="Your Deriv accounts" />
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-2 pt-2">
              {accounts.map((account) => {
                const isActive = account.account_id === activeAccount?.account_id;
                return (
                  <div
                    key={account.account_id}
                    className={cn(
                      'flex items-center justify-between gap-3 rounded-xl border px-3 py-3 transition-colors',
                      isActive
                        ? 'border-primary/40 bg-primary/5'
                        : 'border-border/70 bg-muted/20'
                    )}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <Badge
                          variant="outline"
                          className={cn(
                            'text-[10px] font-semibold uppercase tracking-wide',
                            account.account_type === 'demo'
                              ? 'border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-400'
                              : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                          )}
                        >
                          {account.account_type === 'demo' ? (
                            <Localize i18n_default_text="Demo" />
                          ) : (
                            <Localize i18n_default_text="Real" />
                          )}
                        </Badge>
                        <span className="truncate text-xs font-medium text-muted-foreground">
                          {account.account_id}
                        </span>
                        {isActive && (
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-primary" />
                        )}
                      </div>
                      <p className="mt-1 text-lg font-bold tabular-nums text-foreground">
                        {formatMoney(account.balance, account.currency, 'en-US')}
                      </p>
                    </div>
                    {isActive ? (
                      <span className="shrink-0 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-primary">
                        <Localize i18n_default_text="Active" />
                      </span>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        className="shrink-0 rounded-lg border-border/70 bg-card/60"
                        disabled={switchingId !== null}
                        onClick={() => handleSwitch(account.account_id)}
                      >
                        {switchingId === account.account_id
                          ? localize('Switching...')
                          : localize('Use account')}
                      </Button>
                    )}
                  </div>
                );
              })}
              {error && (
                <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-600 dark:text-rose-400">
                  {error}
                </p>
              )}
              <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                <Button
                  variant="outline"
                  className="h-10 rounded-xl border-border/70 bg-card/60"
                  asChild
                >
                  <a
                    href="https://app.deriv.com/account/api-token"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <ExternalLink className="mr-1.5 h-4 w-4" />
                    <Localize i18n_default_text="Manage on Deriv" />
                  </a>
                </Button>
                <Button
                  variant="outline"
                  className="h-10 rounded-xl border-rose-500/30 bg-rose-500/5 text-rose-600 hover:bg-rose-500/10 dark:text-rose-400"
                  onClick={logout}
                >
                  <LogOut className="mr-1.5 h-4 w-4" />
                  <Localize i18n_default_text="Log out" />
                </Button>
              </div>
            </CardContent>
          </Card>

          <ConnectionCard
            isConnected={isConnected}
            derivEnv={derivEnv}
            maskedAppId={maskedAppId}
            activeAccountId={activeAccountId ?? undefined}
          />
        </div>
      )}
    </PageShell>
  );
}

function ConnectionCard({
  isConnected,
  derivEnv,
  maskedAppId,
  activeAccountId,
}: {
  isConnected: boolean;
  derivEnv: string;
  maskedAppId: string;
  activeAccountId?: string;
}) {
  return (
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
            {isConnected ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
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
        {activeAccountId && (
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">
              <Localize i18n_default_text="Active login" />
            </span>
            <span className="text-xs font-medium text-foreground">{activeAccountId}</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
