'use client';

import { cn } from '@/lib/utils';
import { ChartPlaceholder } from './chart-placeholder';

export interface HeatmapRow {
  label: string;
  percentages: number[];
  totalTicks: number;
}

/**
 * Digit frequency over time: one row per time slice, one column per digit,
 * cell shade proportional to that digit's share inside the slice.
 */
export function FrequencyHeatmap({
  rows,
  className,
  emptyMessage,
}: {
  rows: HeatmapRow[];
  className?: string;
  emptyMessage?: string;
}) {
  if (rows.length === 0) {
    return <ChartPlaceholder message={emptyMessage} className={cn('min-h-[120px]', className)} />;
  }

  const peak = Math.max(...rows.flatMap((row) => row.percentages), 1);

  return (
    <div className={cn('w-full overflow-x-auto', className)}>
      <table className="w-full border-separate border-spacing-1">
        <thead>
          <tr>
            <th className="w-16 text-left text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
              Ticks
            </th>
            {Array.from({ length: 10 }, (_, digit) => (
              <th
                key={digit}
                className="text-center font-mono text-[10px] font-medium text-muted-foreground"
              >
                {digit}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.label}>
              <td className="whitespace-nowrap font-mono text-[10px] text-muted-foreground">
                {row.label}
              </td>
              {row.percentages.map((percent, digit) => {
                const intensity = Math.min(percent / peak, 1);
                return (
                  <td key={digit} className="p-0">
                    <div
                      className="flex h-6 items-center justify-center rounded-[3px] font-mono text-[10px]"
                      style={{
                        backgroundColor: `rgb(var(--primary) / ${(0.08 + intensity * 0.82).toFixed(2)})`,
                        color: intensity > 0.55 ? 'rgb(var(--primary-foreground))' : 'rgb(var(--muted-foreground))',
                      }}
                      title={`${row.label} · digit ${digit}: ${percent.toFixed(1)}% of ${row.totalTicks} ticks`}
                    >
                      {percent.toFixed(0)}
                    </div>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
