'use client';

import { Localize } from '@deriv-com/translations';
import { ArrowLeftRight, ExternalLink, ShieldCheck, Wallet } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { PageShell, LoginRequired } from '@/components/custom/page-shell';
import { useDerivWSContext } from '@/components/custom/deriv-ws-provider';
import { useAppTranslations } from '@/components/custom/i18n-provider';
import { cn } from '@/lib/utils';

function formatMoney(value: string, currency: string): string {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return `${value} ${currency}`;
  return `${amount.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} ${currency}`;
}

export default function TransferPage() {
  const { localize } = useAppTranslations();
  const { auth } = useDerivWSContext();
  const { authState, accounts, activeAccount } = auth;

  return (
    <PageShell>
      <div className="mb-4 flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-indigo-500 text-slate-950 shadow-[0_6px_20px_-6px_rgb(34_211_238/0.7)]">
          <ArrowLeftRight className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground">
            <Localize i18n_default_text="Transfer" />
          </h1>
          <p className="text-sm text-muted-foreground">
            <Localize i18n_default_text="Move funds between your Deriv accounts securely on Deriv." />
          </p>
        </div>
      </div>

      {authState !== 'authenticated' ? (
        <LoginRequired feature={localize('Transfer')} />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_340px]">
          <Card className="infinity-card rounded-2xl border-border/70 bg-card/80 backdrop-blur">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <Wallet className="h-4 w-4 text-primary" />
                <Localize i18n_default_text="Your balances" />
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-2 pt-2">
              {accounts.map((account) => (
                <div
                  key={account.account_id}
                  className={cn(
                    'flex items-center justify-between gap-3 rounded-xl border px-3 py-3',
                    account.account_id === activeAccount?.account_id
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
                    </div>
                    <p className="mt-1 text-lg font-bold tabular-nums text-foreground">
                      {formatMoney(account.balance, account.currency)}
                    </p>
                  </div>
                </div>
              ))}
              <Button
                className="mt-2 h-11 rounded-xl bg-gradient-to-r from-cyan-400 to-indigo-500 font-semibold text-slate-950 shadow-[0_8px_30px_-8px_rgb(34_211_238/0.65)] hover:brightness-110"
                asChild
              >
                <a
                  href="https://app.deriv.com/account/transfer"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <ExternalLink className="mr-1.5 h-4 w-4" />
                  <Localize i18n_default_text="Open Deriv Transfer" />
                </a>
              </Button>
            </CardContent>
          </Card>

          <Card className="infinity-card rounded-2xl border-border/70 bg-card/80 backdrop-blur">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <ShieldCheck className="h-4 w-4 text-primary" />
                <Localize i18n_default_text="How transfers work" />
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 pt-2 text-sm text-muted-foreground">
              <p>
                <Localize i18n_default_text="Transfers are completed on Deriv's secure Transfer page, signed in with the same Deriv account you used here." />
              </p>
              <p>
                <Localize i18n_default_text="Balances shown here update live from Deriv as soon as a transfer completes." />
              </p>
            </CardContent>
          </Card>
        </div>
      )}
    </PageShell>
  );
}
