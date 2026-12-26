'use client';

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Chip } from '@/components/custom/neon';

type GuideTab = 'all' | 'digits' | 'price' | 'growth' | 'leverage';

interface GuideEntry {
  id: string;
  name: string;
  tag: string;
  summary: string;
  detail: string;
  contractTypes: string;
}

const GUIDE_ENTRIES: GuideEntry[] = [
  {
    id: 'matches-differs',
    name: 'Matches / Differs',
    tag: 'Digits',
    summary: 'Bet the last digit equals or differs from your pick.',
    detail:
      'Pick a digit from the ring. Matches pays when the last digit of the exit tick is your digit; Differs pays when it is anything else. Duration is counted in ticks.',
    contractTypes: 'DIGITMATCH · DIGITDIFF',
  },
  {
    id: 'over-under',
    name: 'Over / Under',
    tag: 'Digits',
    summary: 'Bet the last digit lands above or below a barrier.',
    detail:
      'Choose a barrier from the ring. Over pays when the last digit is strictly greater than the barrier; Under pays when it is strictly lower. A tie loses.',
    contractTypes: 'DIGITOVER · DIGITUNDER',
  },
  {
    id: 'even-odd',
    name: 'Even / Odd',
    tag: 'Digits',
    summary: 'Bet on the parity of the last digit.',
    detail:
      'Even pays on 0, 2, 4, 6 and 8. Odd pays on 1, 3, 5, 7 and 9. No digit pick is needed — the ring is only used for the frequency read.',
    contractTypes: 'DIGITEVEN · DIGITODD',
  },
];

const TABS: { id: GuideTab; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'digits', label: 'Digits' },
  { id: 'price', label: 'Price' },
  { id: 'growth', label: 'Growth' },
  { id: 'leverage', label: 'Leverage' },
];

export function InfinityGuide() {
  const [tab, setTab] = useState<GuideTab>('all');
  const [openId, setOpenId] = useState<string | null>(null);
  const entries = tab === 'all' || tab === 'digits' ? GUIDE_ENTRIES : [];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-1.5">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={cn(
              'rounded-full border px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] transition-colors',
              tab === item.id
                ? 'border-[#37e6c4]/50 bg-[#37e6c4]/15 text-[#8ff5e2]'
                : 'border-white/10 bg-white/[0.03] text-slate-400 hover:text-white'
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {entries.length === 0 ? (
        <p className="rounded-xl border border-dashed border-white/10 px-3 py-6 text-center text-xs text-slate-400">
          This console only fires digit contracts. {TABS.find((item) => item.id === tab)?.label}{' '}
          contracts are not available in this build.
        </p>
      ) : (
        <div className="grid gap-2 sm:grid-cols-2">
          {entries.map((entry) => {
            const open = openId === entry.id;
            return (
              <div
                key={entry.id}
                className="rounded-xl border border-white/8 bg-white/[0.02] transition-colors hover:border-fuchsia-400/30"
              >
                <button
                  type="button"
                  onClick={() => setOpenId(open ? null : entry.id)}
                  aria-expanded={open}
                  className="flex w-full items-start justify-between gap-2 px-3 py-2.5 text-left"
                >
                  <span className="min-w-0">
                    <span className="block text-[13px] font-semibold text-slate-100">{entry.name}</span>
                    <span className="mt-1 block text-xs leading-relaxed text-slate-400">
                      {entry.summary}
                    </span>
                  </span>
                  <span className="flex shrink-0 items-center gap-1.5">
                    <Chip tone="teal">{entry.tag}</Chip>
                    <ChevronDown
                      className={cn('h-3.5 w-3.5 text-slate-500 transition-transform', open && 'rotate-180')}
                    />
                  </span>
                </button>
                {open && (
                  <div className="space-y-2 border-t border-white/5 px-3 py-2.5">
                    <p className="text-xs leading-relaxed text-slate-300">{entry.detail}</p>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-fuchsia-200/60">
                      {entry.contractTypes}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
