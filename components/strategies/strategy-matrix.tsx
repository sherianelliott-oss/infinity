'use client';

import { Check, Trash2 } from 'lucide-react';
import { Chip, NeonButton } from '@/components/custom/neon';
import { cn } from '@/lib/utils';
import type { Strategy } from '@/lib/strategies';

function badgeTone(badge: string) {
  if (badge === 'LAB') return 'magenta' as const;
  if (badge === 'GEN SIGMA') return 'amber' as const;
  return 'teal' as const;
}

function StrategyName({ strategy }: { strategy: Strategy }) {
  return (
    <div className="min-w-0">
      <p className="truncate text-[13px] font-semibold text-slate-100">{strategy.name}</p>
      <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-fuchsia-200/50">
        {strategy.badge}
      </p>
    </div>
  );
}

function ApplyButton({
  strategy,
  active,
  onApply,
}: {
  strategy: Strategy;
  active: boolean;
  onApply: (strategy: Strategy) => void;
}) {
  if (active) {
    return (
      <Chip tone="teal" className="whitespace-nowrap">
        <Check className="h-3 w-3" /> Applied
      </Chip>
    );
  }
  return (
    <NeonButton
      tone={strategy.source === 'lab' ? 'magenta' : 'teal'}
      onClick={() => onApply(strategy)}
      className="whitespace-nowrap"
    >
      {strategy.source === 'lab' ? 'Push' : 'Apply'}
    </NeonButton>
  );
}

export function StrategyMatrix({
  strategies,
  activeId,
  onApply,
  onDelete,
}: {
  strategies: Strategy[];
  activeId: string | null;
  onApply: (strategy: Strategy) => void;
  onDelete: (strategy: Strategy) => void;
}) {
  return (
    <div>
      {/* Desktop table */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[720px] border-collapse text-left">
          <thead>
            <tr className="border-b border-white/10 text-[10px] uppercase tracking-[0.14em] text-slate-500">
              <th className="py-2 pr-3 font-semibold">Strategy</th>
              <th className="py-2 pr-3 font-semibold">Type</th>
              <th className="py-2 pr-3 font-semibold">Market</th>
              <th className="py-2 pr-3 font-semibold">Win rate</th>
              <th className="py-2 pr-3 font-semibold">Execution rule</th>
              <th className="py-2 text-right font-semibold">Action</th>
            </tr>
          </thead>
          <tbody>
            {strategies.map((strategy) => {
              const active = activeId === strategy.id;
              return (
                <tr
                  key={strategy.id}
                  className={cn(
                    'border-b border-white/5 align-middle transition-colors hover:bg-white/[0.03]',
                    active && 'bg-[#37e6c4]/5'
                  )}
                >
                  <td className="py-2.5 pr-3">
                    <StrategyName strategy={strategy} />
                  </td>
                  <td className="py-2.5 pr-3 text-xs text-slate-400">{strategy.type}</td>
                  <td className="py-2.5 pr-3 text-xs text-slate-400">{strategy.market}</td>
                  <td className="py-2.5 pr-3">
                    <Chip tone={badgeTone(strategy.badge)}>{strategy.winRate}</Chip>
                  </td>
                  <td className="max-w-[280px] py-2.5 pr-3 text-xs leading-relaxed text-slate-300">
                    {strategy.rule}
                  </td>
                  <td className="py-2.5">
                    <div className="flex items-center justify-end gap-1.5">
                      {strategy.source === 'lab' && (
                        <button
                          type="button"
                          aria-label={`Delete ${strategy.name}`}
                          onClick={() => onDelete(strategy)}
                          className="rounded-md border border-white/10 p-1.5 text-slate-400 transition-colors hover:border-[#ff4fd8]/40 hover:text-[#ff9fe8]"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      )}
                      <ApplyButton strategy={strategy} active={active} onApply={onApply} />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile cards */}
      <div className="space-y-2 md:hidden">
        {strategies.map((strategy) => {
          const active = activeId === strategy.id;
          return (
            <div
              key={strategy.id}
              className={cn(
                'rounded-xl border border-white/8 bg-white/[0.02] px-3 py-2.5',
                active && 'border-[#37e6c4]/40 bg-[#37e6c4]/5'
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <StrategyName strategy={strategy} />
                <ApplyButton strategy={strategy} active={active} onApply={onApply} />
              </div>
              <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-[11px] text-slate-400">
                <div>
                  <dt className="uppercase tracking-[0.12em] text-slate-500">Type</dt>
                  <dd>{strategy.type}</dd>
                </div>
                <div>
                  <dt className="uppercase tracking-[0.12em] text-slate-500">Market</dt>
                  <dd>{strategy.market}</dd>
                </div>
                <div>
                  <dt className="uppercase tracking-[0.12em] text-slate-500">Win rate</dt>
                  <dd>{strategy.winRate}</dd>
                </div>
                <div>
                  <dt className="uppercase tracking-[0.12em] text-slate-500">Action</dt>
                  <dd>
                    {strategy.source === 'lab' && (
                      <button
                        type="button"
                        onClick={() => onDelete(strategy)}
                        className="text-[#ff9fe8] underline-offset-2 hover:underline"
                      >
                        Delete
                      </button>
                    )}
                  </dd>
                </div>
              </dl>
              <p className="mt-2 text-[11px] leading-relaxed text-slate-300">{strategy.rule}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
