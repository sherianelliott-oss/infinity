'use client';

import { Bot, ScanLine, Waves } from 'lucide-react';
import { Chip, PanelRow } from '@/components/custom/neon';
import {
  coldestDigit,
  hottestDigit,
  overUnderSignal,
  parityRun,
  paritySignal,
} from '@/lib/market-analysis';
import type { WindowStats } from '@/lib/market-analysis';

/**
 * The three live analyzers at the top of the Strategy Matrix. Each one reads
 * the same tick window the ring uses, so the numbers move with the market.
 */
export function Analyzers({ stats, lastDigits }: { stats: WindowStats; lastDigits: number[] }) {
  const overUnder = overUnderSignal(stats.percentages);
  const cold = coldestDigit(stats.percentages);
  const hot = hottestDigit(stats.percentages);
  const parity = paritySignal(stats.percentages);
  const run = parityRun(lastDigits);
  const observed = <Chip>{stats.totalTicks} ticks · observed</Chip>;

  return (
    <div className="space-y-2">
      <PanelRow
        icon={<Bot className="h-4 w-4" />}
        title="AI Over / Under Analyzer"
        subtitle="Reads the strongest barrier the tick set can take the call on."
        right={
          <div className="flex flex-wrap items-center justify-end gap-1.5">
            <Chip tone="teal">{overUnder.label}</Chip>
            {observed}
          </div>
        }
      />
      <PanelRow
        icon={<ScanLine className="h-4 w-4" />}
        title="AI Matches / Differs Analyzer"
        subtitle="Ranks the best digit to match and to differ, coldest last."
        right={
          <div className="flex flex-wrap items-center justify-end gap-1.5">
            <Chip tone="magenta">
              Match {hot} · Differ {cold}
            </Chip>
            {observed}
          </div>
        }
      />
      <PanelRow
        icon={<Waves className="h-4 w-4" />}
        title="Even / Odd Signal"
        subtitle="Parity pressure across the live window."
        right={
          <div className="flex flex-wrap items-center justify-end gap-1.5">
            <Chip tone="teal">
              Even {parity.even.toFixed(1)}% · Odd {parity.odd.toFixed(1)}%
            </Chip>
            {run && run.length >= 2 ? (
              <Chip tone="amber">
                Run {run.length}× {run.digit % 2 === 0 ? 'even' : 'odd'}
              </Chip>
            ) : (
              <Chip>No run</Chip>
            )}
          </div>
        }
      />
    </div>
  );
}
