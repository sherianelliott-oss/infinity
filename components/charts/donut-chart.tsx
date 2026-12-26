'use client';

import { cn } from '@/lib/utils';
import { ChartPlaceholder } from './chart-placeholder';

export interface DonutSegment {
  label: string;
  value: number;
  color: string;
}

export interface DonutChartProps {
  segments: DonutSegment[];
  size?: number;
  thickness?: number;
  /** Big number in the middle of the ring. */
  centerLabel?: string;
  /** Small caption under the center label. */
  centerSub?: string;
  className?: string;
  emptyMessage?: string;
}

const RADIUS = 42;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/** Two-or-more part ring chart with a legend underneath. */
export function DonutChart({
  segments,
  size = 148,
  thickness = 14,
  centerLabel,
  centerSub,
  className,
  emptyMessage,
}: DonutChartProps) {
  const total = segments.reduce((sum, segment) => sum + segment.value, 0);

  if (total <= 0) {
    return <ChartPlaceholder message={emptyMessage} className={cn('min-h-[148px]', className)} />;
  }

  let offset = 0;

  return (
    <div className={cn('flex flex-col items-center gap-3', className)}>
      <div className="relative" style={{ width: size, height: size }}>
        <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" role="img" aria-label="Split chart">
          <circle
            cx={50}
            cy={50}
            r={RADIUS}
            fill="none"
            stroke="rgb(var(--muted))"
            strokeWidth={thickness}
          />
          {segments.map((segment) => {
            const fraction = segment.value / total;
            const dash = fraction * CIRCUMFERENCE;
            const element = (
              <circle
                key={segment.label}
                cx={50}
                cy={50}
                r={RADIUS}
                fill="none"
                stroke={segment.color}
                strokeWidth={thickness}
                strokeDasharray={`${dash} ${CIRCUMFERENCE - dash}`}
                strokeDashoffset={-offset}
                strokeLinecap="butt"
              />
            );
            offset += dash;
            return element;
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          {centerLabel && <span className="text-xl font-semibold leading-none">{centerLabel}</span>}
          {centerSub && <span className="mt-1 text-[11px] text-muted-foreground">{centerSub}</span>}
        </div>
      </div>
      <ul className="flex w-full flex-col gap-1">
        {segments.map((segment) => (
          <li key={segment.label} className="flex items-center justify-between gap-2 text-xs">
            <span className="flex min-w-0 items-center gap-1.5 text-muted-foreground">
              <span
                className="h-2 w-2 shrink-0 rounded-full"
                style={{ backgroundColor: segment.color }}
              />
              <span className="truncate">{segment.label}</span>
            </span>
            <span className="font-mono text-foreground">
              {((segment.value / total) * 100).toFixed(1)}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
