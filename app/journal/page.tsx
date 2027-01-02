'use client';

import { useState } from 'react';
import { BookOpen, FileText, ListOrdered, Table2, Target } from 'lucide-react';
import { AppShell } from '@/components/custom/app-shell';
import { NeonButton, Panel } from '@/components/custom/neon';
import { TradeTable } from '@/components/journal/trade-table';
import { OpenPositionsView } from '@/components/journal/open-positions-view';
import { DailyGoalView } from '@/components/journal/daily-goal-view';
import { StatementView } from '@/components/journal/statement-view';
import { useDerivWSContext } from '@/components/custom/deriv-ws-provider';
import { useDigitsTrading } from '@/hooks/use-digits-trading';
import { cn } from '@/lib/utils';

const VIEWS = [
  { id: 'goal', label: 'Daily goal', icon: Target },
  { id: 'open', label: 'Open positions', icon: ListOrdered },
  { id: 'trades', label: 'Trade table', icon: Table2 },
  { id: 'statement', label: 'Statement', icon: FileText },
] as const;

type ViewId = (typeof VIEWS)[number]['id'];

export default function JournalPage() {
  const { ws, isConnected, isExhausted, auth } = useDerivWSContext();
  const trading = useDigitsTrading({
    ws,
    isConnected,
    isExhausted,
    isAuthenticated: !!auth.wsUrl,
    onAuthWSFailed: auth.logout,
  });
  const [view, setView] = useState<ViewId>('trades');

  const currency = auth.activeAccount?.currency ?? 'USD';
  const isAuthenticated = auth.authState === 'authenticated';

  return (
    <AppShell
      title="Reports"
      subtitle="Every contract this account closed, straight from the Deriv profit table."
      icon={<BookOpen className="h-5 w-5" />}
    >
      {!isAuthenticated && (
        <Panel label="Session">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-slate-400">
              Log in with Deriv to load your trades, open positions and statement.
            </p>
            <NeonButton
              tone="teal"
              onClick={() => void auth.login()}
              disabled={auth.authState === 'authenticating'}
            >
              {auth.authState === 'authenticating' ? 'Connecting…' : 'Log in'}
            </NeonButton>
          </div>
        </Panel>
      )}

      <div className="grid gap-3 lg:grid-cols-[190px_minmax(0,1fr)]">
        <nav className="flex gap-1.5 overflow-x-auto rounded-2xl border border-fuchsia-400/20 bg-[#140a1c]/70 p-2 backdrop-blur lg:flex-col lg:overflow-visible">
          {VIEWS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setView(id)}
              aria-current={view === id ? 'page' : undefined}
              className={cn(
                'flex shrink-0 items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[12px] font-medium transition-colors',
                view === id
                  ? 'bg-[#37e6c4]/15 text-[#8ff5e2]'
                  : 'text-slate-300 hover:bg-white/[0.06] hover:text-white'
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </nav>

        <Panel>
          {view === 'trades' && (
            <TradeTable
              closedPositions={trading.closedPositions}
              currency={currency}
              isLoading={trading.isLoading}
              onRefresh={() => void trading.refreshClosedPositions()}
            />
          )}
          {view === 'open' && (
            <OpenPositionsView
              openPositions={trading.openPositions}
              onSell={trading.sellContract}
              sellingId={trading.sellingId}
            />
          )}
          {view === 'goal' && (
            <DailyGoalView closedPositions={trading.closedPositions} currency={currency} />
          )}
          {view === 'statement' && (
            <StatementView closedPositions={trading.closedPositions} currency={currency} />
          )}
        </Panel>
      </div>
    </AppShell>
  );
}
