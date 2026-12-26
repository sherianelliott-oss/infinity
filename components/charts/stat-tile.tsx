'use client';

import { cn } from '@/lib/utils';

export interface StatTileProps {
  label: string;
  value: string;
  hint?: string;
  tone?: 'default' | 'up' | 'down';
  className?: string;
}

/** Compact KPI tile used across the top of the charts dashboard. */
export function StatTile({ label, value, hint, tone = 'default', className }: StatTileProps) {
  return (
    <div
      className={cn(
        'rounded-lg border bg-card px-3 py-2.5 text-card-foreground shadow-sm',
        className
      )}
    >
      <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p
        className={cn(
          'mt-1 font-mono text-lg font-semibold leading-none',
          tone === 'up' && 'text-buy-background',
          tone === 'down' && 'text-sell-background'
        )}
      >
        {value}
      </p>
      {hint && <p className="mt-1 text-[11px] text-muted-foreground">{hint}</p>}
    </div>
  );
}
