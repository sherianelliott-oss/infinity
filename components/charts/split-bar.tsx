'use client';

import { cn } from '@/lib/utils';
import { ChartPlaceholder } from './chart-placeholder';

export interface SplitBarSegment {
  label: string;
  value: number;
  color: string;
}

export interface SplitBarProps {
  segments: SplitBarSegment[];
  className?: string;
  /** Show the percentage inside each segment when it is wide enough. */
  showPercent?: boolean;
  emptyMessage?: string;
}

/** Single horizontal bar split into proportional segments, with a legend. */
export function SplitBar({
  segments,
  className,
  showPercent = true,
  emptyMessage,
}: SplitBarProps) {
  const total = segments.reduce((sum, segment) => sum + segment.value, 0);

  if (total <= 0) {
    return <ChartPlaceholder message={emptyMessage} className={cn('min-h-[44px]', className)} />;
  }

  return (
    <div className={cn('w-full', className)}>
      <div className="flex h-7 w-full overflow-hidden rounded-md">
        {segments.map((segment) => {
          const percent = (segment.value / total) * 100;
          return (
            <div
              key={segment.label}
              className="flex items-center justify-center overflow-hidden transition-[width] duration-300"
              style={{ width: `${percent}%`, backgroundColor: segment.color }}
              title={`${segment.label}: ${percent.toFixed(1)}%`}
            >
              {showPercent && percent >= 14 && (
                <span className="px-1 text-[11px] font-semibold text-white">
                  {percent.toFixed(0)}%
                </span>
              )}
            </div>
          );
        })}
      </div>
      <ul className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
        {segments.map((segment) => (
          <li key={segment.label} className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <span
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ backgroundColor: segment.color }}
            />
            <span>{segment.label}</span>
            <span className="font-mono text-foreground">
              {((segment.value / total) * 100).toFixed(1)}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
