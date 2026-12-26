'use client';

import { useId } from 'react';
import { cn } from '@/lib/utils';
import { ChartPlaceholder } from './chart-placeholder';

export interface AreaChartProps {
  values: number[];
  /** Rendered height in px. */
  height?: number;
  /** Any CSS colour; defaults to the theme's first chart token. */
  color?: string;
  className?: string;
  formatValue?: (value: number) => string;
  /** Show the max/min values at the right edge. */
  showRange?: boolean;
  /** Draw a dashed line at the series average. */
  showAverage?: boolean;
  emptyMessage?: string;
  ariaLabel?: string;
}

const VIEW_W = 600;
const VIEW_H = 200;
const PAD = 8;

/** Lightweight, dependency-free line + gradient area chart. */
export function AreaChart({
  values,
  height = 200,
  color = 'rgb(var(--chart-1))',
  className,
  formatValue = (value) => value.toFixed(2),
  showRange = true,
  showAverage = false,
  emptyMessage,
  ariaLabel = 'Series chart',
}: AreaChartProps) {
  const gradientId = `area-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;

  if (values.length < 2) {
    return <ChartPlaceholder message={emptyMessage} className={className} />;
  }

  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const x = (index: number) => (index / (values.length - 1)) * VIEW_W;
  const y = (value: number) => VIEW_H - PAD - ((value - min) / span) * (VIEW_H - PAD * 2);

  const line = values
    .map((value, index) => `${index === 0 ? 'M' : 'L'}${x(index).toFixed(2)},${y(value).toFixed(2)}`)
    .join(' ');
  const area = `${line} L${VIEW_W},${VIEW_H} L0,${VIEW_H} Z`;
  const average = values.reduce((sum, value) => sum + value, 0) / values.length;

  return (
    <div className={cn('relative w-full', className)} style={{ height }}>
      <svg
        viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
        preserveAspectRatio="none"
        className="h-full w-full"
        role="img"
        aria-label={ariaLabel}
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.32} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <path d={area} fill={`url(#${gradientId})`} />
        {showAverage && (
          <line
            x1={0}
            x2={VIEW_W}
            y1={y(average)}
            y2={y(average)}
            stroke="rgb(var(--muted-foreground) / 0.5)"
            strokeWidth={1}
            strokeDasharray="4 4"
            vectorEffect="non-scaling-stroke"
          />
        )}
        <path
          d={line}
          fill="none"
          stroke={color}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      {showRange && (
        <div className="pointer-events-none absolute inset-y-0 right-0 flex flex-col justify-between py-1 pl-1 font-mono text-[10px] text-muted-foreground">
          <span>{formatValue(max)}</span>
          <span>{formatValue(min)}</span>
        </div>
      )}
    </div>
  );
}
