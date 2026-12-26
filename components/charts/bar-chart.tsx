'use client';

import { cn } from '@/lib/utils';
import { ChartPlaceholder } from './chart-placeholder';

export interface BarChartItem {
  label: string;
  value: number;
  /** Tooltip text shown on hover. */
  hint?: string;
  /** Draw this bar in the accent colour. */
  accent?: boolean;
}

export interface BarChartProps {
  items: BarChartItem[];
  /** Rendered height of the plot area in px. */
  height?: number;
  className?: string;
  formatValue?: (value: number) => string;
  emptyMessage?: string;
}

/** Vertical bar chart built from plain flex boxes — responsive and theme-aware. */
export function BarChart({
  items,
  height = 160,
  className,
  formatValue = (value) => value.toFixed(1),
  emptyMessage,
}: BarChartProps) {
  if (items.length === 0) {
    return <ChartPlaceholder message={emptyMessage} className={className} />;
  }

  const max = Math.max(...items.map((item) => item.value), 0.0001);

  return (
    <div className={cn('w-full', className)}>
      <div className="relative" style={{ height }}>
        {/* grid lines */}
        {[0.25, 0.5, 0.75].map((ratio) => (
          <div
            key={ratio}
            className="absolute inset-x-0 border-t border-dashed border-border/70"
            style={{ top: `${ratio * 100}%` }}
          />
        ))}
        <div className="absolute inset-0 flex items-end gap-1.5 sm:gap-2">
          {items.map((item) => (
            <div
              key={item.label}
              className="group flex h-full flex-1 flex-col items-center justify-end gap-1"
              title={item.hint ?? `${item.label}: ${formatValue(item.value)}`}
            >
              <span className="font-mono text-[10px] text-muted-foreground group-hover:text-foreground">
                {formatValue(item.value)}
              </span>
              <div
                className={cn(
                  'w-full rounded-t-[3px] transition-colors',
                  item.accent
                    ? 'bg-[rgb(var(--chart-1))]'
                    : 'bg-[rgb(var(--primary)/0.55)] group-hover:bg-[rgb(var(--primary)/0.8)]'
                )}
                style={{ height: `${Math.max((item.value / max) * 100, item.value > 0 ? 2 : 0)}%` }}
              />
            </div>
          ))}
        </div>
      </div>
      <div className="mt-1.5 flex gap-1.5 sm:gap-2">
        {items.map((item) => (
          <span
            key={item.label}
            className={cn(
              'flex-1 truncate text-center font-mono text-[11px]',
              item.accent ? 'font-semibold text-foreground' : 'text-muted-foreground'
            )}
          >
            {item.label}
          </span>
        ))}
      </div>
    </div>
  );
}
