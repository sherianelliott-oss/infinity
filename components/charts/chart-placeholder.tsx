'use client';

import { cn } from '@/lib/utils';

/** Shown inside a chart card while there is not enough live data to draw it. */
export function ChartPlaceholder({
  message = 'Waiting for ticks…',
  className,
}: {
  message?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex h-full w-full items-center justify-center rounded-md border border-dashed border-border text-xs text-muted-foreground',
        className
      )}
    >
      {message}
    </div>
  );
}
