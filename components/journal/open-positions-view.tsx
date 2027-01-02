'use client';

import { NeonButton } from '@/components/custom/neon';
import { getSymbolDisplayName } from '@/lib/active-symbols-display-names';
import { cn } from '@/lib/utils';
import type { OpenPosition } from '@/hooks/use-open-positions';

const CONTRACT_TYPE_LABELS: Record<string, string> = {
  DIGITMATCH: 'Matches',
  DIGITDIFF: 'Differs',
  DIGITOVER: 'Over',
  DIGITUNDER: 'Under',
  DIGITEVEN: 'Even',
  DIGITODD: 'Odd',
};

/** Running contracts, with the same sell action the dashboard offers. */
export function OpenPositionsView({
  openPositions,
  onSell,
  sellingId,
}: {
  openPositions: OpenPosition[];
  onSell: (contractId: number, bidPrice: string) => Promise<void>;
  sellingId: number | null;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[680px] border-collapse text-left">
        <thead>
          <tr className="border-b border-white/10 text-[10px] uppercase tracking-[0.14em] text-slate-500">
            <th className="py-2 pr-3 font-semibold">Type</th>
            <th className="py-2 pr-3 font-semibold">Market</th>
            <th className="py-2 pr-3 text-right font-semibold">Stake</th>
            <th className="py-2 pr-3 text-right font-semibold">Current value</th>
            <th className="py-2 pr-3 text-right font-semibold">P&amp;L</th>
            <th className="py-2 text-right font-semibold">Action</th>
          </tr>
        </thead>
        <tbody>
          {openPositions.map((position) => {
            const profit = Number(position.profit);
            const isProfit = profit >= 0;
            return (
              <tr key={position.contract_id} className="border-b border-white/5 hover:bg-white/[0.03]">
                <td className="py-2 pr-3 text-xs font-semibold text-slate-100">
                  {CONTRACT_TYPE_LABELS[position.contract_type] ?? position.contract_type}
                  {position.barrier ? (
                    <span className="ml-1 text-[10px] text-slate-500">({position.barrier})</span>
                  ) : null}
                </td>
                <td className="py-2 pr-3 text-[11px] text-slate-400">
                  {getSymbolDisplayName(position.underlying_symbol)}
                </td>
                <td className="py-2 pr-3 text-right text-[11px] text-slate-300">
                  {Number(position.buy_price).toFixed(2)} {position.currency}
                </td>
                <td className="py-2 pr-3 text-right text-[11px] text-slate-300">
                  {Number(position.bid_price).toFixed(2)} {position.currency}
                </td>
                <td
                  className={cn(
                    'py-2 pr-3 text-right text-[11px] font-semibold',
                    isProfit ? 'text-emerald-400' : 'text-rose-400'
                  )}
                >
                  {isProfit ? '+' : ''}
                  {profit.toFixed(2)}
                </td>
                <td className="py-2 text-right">
                  <NeonButton
                    onClick={() => void onSell(position.contract_id, position.bid_price)}
                    disabled={sellingId === position.contract_id || position.is_valid_to_sell !== 1}
                  >
                    {sellingId === position.contract_id ? 'Selling…' : 'Sell'}
                  </NeonButton>
                </td>
              </tr>
            );
          })}
          {openPositions.length === 0 && (
            <tr>
              <td colSpan={6} className="py-8 text-center text-xs text-slate-500">
                No open contracts right now.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
