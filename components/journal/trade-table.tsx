'use client';

import { useMemo, useState } from 'react';
import { RefreshCw, Search } from 'lucide-react';
import { Chip, NeonButton, neonInputClass } from '@/components/custom/neon';
import { cn } from '@/lib/utils';
import type { ClosedPosition } from '@/hooks/use-closed-positions';

const CONTRACT_TYPE_LABELS: Record<string, string> = {
  DIGITMATCH: 'Matches',
  DIGITDIFF: 'Differs',
  DIGITOVER: 'Over',
  DIGITUNDER: 'Under',
  DIGITEVEN: 'Even',
  DIGITODD: 'Odd',
};

const SOURCES = [
  { id: 'all', label: 'All' },
  { id: 'manual', label: 'Manual' },
  { id: 'bulk', label: 'Bulk' },
  { id: 'auto', label: 'Auto' },
] as const;

type Source = (typeof SOURCES)[number]['id'];

export function formatReportTime(epochSeconds: number): string {
  return new Date(epochSeconds * 1000).toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function formatMoney(value: number): string {
  return value.toFixed(2);
}

/**
 * The trade table: every closed contract from the Deriv profit table, with
 * source tabs, a search box and a date range. This console only places single
 * manual contracts, so the Bulk and Auto tabs stay empty by design.
 */
export function TradeTable({
  closedPositions,
  currency,
  isLoading,
  onRefresh,
}: {
  closedPositions: ClosedPosition[];
  currency: string;
  isLoading: boolean;
  onRefresh: () => void;
}) {
  const [source, setSource] = useState<Source>('all');
  const [query, setQuery] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const rows = useMemo(() => {
    const search = query.trim().toLowerCase();
    const fromTime = from ? new Date(`${from}T00:00:00`).getTime() : null;
    const toTime = to ? new Date(`${to}T23:59:59`).getTime() : null;

    return closedPositions
      .filter((position) => {
        // Only manual contracts exist in this build.
        if (source === 'bulk' || source === 'auto') return false;
        const label = CONTRACT_TYPE_LABELS[position.contract_type] ?? position.contract_type;
        if (search && !`${label} ${position.contract_type} ${position.contract_id}`.toLowerCase().includes(search)) {
          return false;
        }
        const boughtAt = position.purchase_time * 1000;
        if (fromTime !== null && boughtAt < fromTime) return false;
        if (toTime !== null && boughtAt > toTime) return false;
        return true;
      })
      .sort((a, b) => b.purchase_time - a.purchase_time);
  }, [closedPositions, source, query, from, to]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex rounded-lg border border-white/10 bg-black/30 p-0.5">
          {SOURCES.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSource(item.id)}
              className={cn(
                'rounded-md px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] transition-colors',
                source === item.id
                  ? 'bg-[#37e6c4]/20 text-[#8ff5e2]'
                  : 'text-slate-400 hover:text-white'
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        <label className="relative min-w-[160px] flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search contract, market, id"
            aria-label="Search trades"
            className={cn(neonInputClass, 'py-1.5 pl-8 text-xs')}
          />
        </label>

        <div className="flex items-center gap-1.5">
          <input
            type="date"
            value={from}
            onChange={(event) => setFrom(event.target.value)}
            aria-label="From date"
            className={cn(neonInputClass, 'w-auto py-1.5 text-xs')}
          />
          <span className="text-xs text-slate-500">→</span>
          <input
            type="date"
            value={to}
            onChange={(event) => setTo(event.target.value)}
            aria-label="To date"
            className={cn(neonInputClass, 'w-auto py-1.5 text-xs')}
          />
          <NeonButton onClick={onRefresh} aria-label="Refresh trades">
            <RefreshCw className={cn('h-3 w-3', isLoading && 'animate-spin')} />
          </NeonButton>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] border-collapse text-left">
          <thead>
            <tr className="border-b border-white/10 text-[10px] uppercase tracking-[0.14em] text-slate-500">
              <th className="py-2 pr-3 font-semibold">Type</th>
              <th className="py-2 pr-3 font-semibold">Ref. ID</th>
              <th className="py-2 pr-3 font-semibold">Currency</th>
              <th className="py-2 pr-3 font-semibold">Buy time</th>
              <th className="py-2 pr-3 text-right font-semibold">Stake</th>
              <th className="py-2 pr-3 font-semibold">Sell time</th>
              <th className="py-2 pr-3 text-right font-semibold">Contract value</th>
              <th className="py-2 text-right font-semibold">Total P/L</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((position) => {
              const profit = position.sell_price - position.buy_price;
              const isProfit = profit >= 0;
              return (
                <tr key={position.contract_id} className="border-b border-white/5 hover:bg-white/[0.03]">
                  <td className="py-2 pr-3">
                    <span className="text-xs font-semibold text-slate-100">
                      {CONTRACT_TYPE_LABELS[position.contract_type] ?? position.contract_type}
                    </span>
                    <span className="ml-1 text-[10px] uppercase tracking-wide text-slate-500">
                      {position.contract_type}
                    </span>
                  </td>
                  <td className="py-2 pr-3 font-mono text-[11px] text-slate-400">
                    {position.contract_id}
                  </td>
                  <td className="py-2 pr-3">
                    <Chip>{currency}</Chip>
                  </td>
                  <td className="py-2 pr-3 text-[11px] text-slate-400">
                    {formatReportTime(position.purchase_time)}
                  </td>
                  <td className="py-2 pr-3 text-right text-[11px] text-slate-300">
                    {formatMoney(position.buy_price)}
                  </td>
                  <td className="py-2 pr-3 text-[11px] text-slate-400">
                    {formatReportTime(position.sell_time)}
                  </td>
                  <td className="py-2 pr-3 text-right text-[11px] text-slate-300">
                    {formatMoney(position.payout)}
                  </td>
                  <td
                    className={cn(
                      'py-2 text-right text-[11px] font-semibold',
                      isProfit ? 'text-emerald-400' : 'text-rose-400'
                    )}
                  >
                    {isProfit ? '+' : ''}
                    {formatMoney(profit)}
                  </td>
                </tr>
              );
            })}
            {rows.length === 0 && (
              <tr>
                <td colSpan={8} className="py-8 text-center text-xs text-slate-500">
                  {source === 'bulk' || source === 'auto'
                    ? 'This console only places manual contracts — no bulk or auto trades to report.'
                    : closedPositions.length === 0
                      ? 'No closed contracts yet.'
                      : 'No trades match this filter.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
