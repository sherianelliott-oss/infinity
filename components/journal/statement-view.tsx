'use client';

import { useMemo } from 'react';
import { cn } from '@/lib/utils';
import type { ClosedPosition } from '@/hooks/use-closed-positions';

interface MonthRow {
  key: string;
  label: string;
  trades: number;
  stake: number;
  payout: number;
}

/** Month-by-month statement built from the closed contracts. */
export function StatementView({
  closedPositions,
  currency,
}: {
  closedPositions: ClosedPosition[];
  currency: string;
}) {
  const rows = useMemo(() => {
    const months = new Map<string, MonthRow>();
    for (const position of closedPositions) {
      const soldAt = new Date(position.sell_time * 1000);
      const key = `${soldAt.getFullYear()}-${String(soldAt.getMonth() + 1).padStart(2, '0')}`;
      const existing =
        months.get(key) ??
        ({
          key,
          label: soldAt.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }),
          trades: 0,
          stake: 0,
          payout: 0,
        } satisfies MonthRow);
      existing.trades += 1;
      existing.stake += position.buy_price;
      existing.payout += position.sell_price;
      months.set(key, existing);
    }
    return Array.from(months.values()).sort((a, b) => (a.key < b.key ? 1 : -1));
  }, [closedPositions]);

  const totals = rows.reduce(
    (acc, row) => ({
      trades: acc.trades + row.trades,
      stake: acc.stake + row.stake,
      payout: acc.payout + row.payout,
    }),
    { trades: 0, stake: 0, payout: 0 }
  );

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[560px] border-collapse text-left">
        <thead>
          <tr className="border-b border-white/10 text-[10px] uppercase tracking-[0.14em] text-slate-500">
            <th className="py-2 pr-3 font-semibold">Month</th>
            <th className="py-2 pr-3 text-right font-semibold">Trades</th>
            <th className="py-2 pr-3 text-right font-semibold">Total stake</th>
            <th className="py-2 pr-3 text-right font-semibold">Total payout</th>
            <th className="py-2 text-right font-semibold">Net P/L</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const net = row.payout - row.stake;
            return (
              <tr key={row.key} className="border-b border-white/5 hover:bg-white/[0.03]">
                <td className="py-2 pr-3 text-xs font-semibold text-slate-100">{row.label}</td>
                <td className="py-2 pr-3 text-right text-[11px] text-slate-300">{row.trades}</td>
                <td className="py-2 pr-3 text-right text-[11px] text-slate-300">
                  {row.stake.toFixed(2)} {currency}
                </td>
                <td className="py-2 pr-3 text-right text-[11px] text-slate-300">
                  {row.payout.toFixed(2)} {currency}
                </td>
                <td
                  className={cn(
                    'py-2 text-right text-[11px] font-semibold',
                    net >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  )}
                >
                  {net >= 0 ? '+' : ''}
                  {net.toFixed(2)}
                </td>
              </tr>
            );
          })}
          {rows.length === 0 && (
            <tr>
              <td colSpan={5} className="py-8 text-center text-xs text-slate-500">
                No closed contracts to summarise yet.
              </td>
            </tr>
          )}
          {rows.length > 0 && (
            <tr className="border-t border-white/10">
              <td className="py-2 pr-3 text-[11px] uppercase tracking-[0.12em] text-slate-400">
                Total
              </td>
              <td className="py-2 pr-3 text-right text-[11px] text-slate-200">{totals.trades}</td>
              <td className="py-2 pr-3 text-right text-[11px] text-slate-200">
                {totals.stake.toFixed(2)} {currency}
              </td>
              <td className="py-2 pr-3 text-right text-[11px] text-slate-200">
                {totals.payout.toFixed(2)} {currency}
              </td>
              <td
                className={cn(
                  'py-2 text-right text-[11px] font-semibold',
                  totals.payout - totals.stake >= 0 ? 'text-emerald-400' : 'text-rose-400'
                )}
              >
                {totals.payout - totals.stake >= 0 ? '+' : ''}
                {(totals.payout - totals.stake).toFixed(2)}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
