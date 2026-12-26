'use client';

import { cn } from '@/lib/utils';
import { digitColor } from '@/lib/digit-analytics';
import { ChartPlaceholder } from './chart-placeholder';

/** Colour-coded strip of the most recent last digits, newest on the right. */
export function DigitSequenceStrip({
  digits,
  max = 120,
  className,
  emptyMessage,
}: {
  digits: number[];
  max?: number;
  className?: string;
  emptyMessage?: string;
}) {
  if (digits.length === 0) {
    return <ChartPlaceholder message={emptyMessage} className={cn('min-h-[60px]', className)} />;
  }

  const visible = digits.slice(-max);

  return (
    <div className={cn('w-full', className)}>
      <div className="flex flex-wrap-reverse justify-end gap-1">
        {visible.map((digit, index) => (
          <span
            key={`${index}-${digit}`}
            className={cn(
              'flex h-5 w-5 items-center justify-center rounded-[4px] font-mono text-[10px] font-semibold text-white',
              index === visible.length - 1 && 'ring-2 ring-foreground/70 ring-offset-1 ring-offset-background'
            )}
            style={{ backgroundColor: digitColor(digit, 0.9) }}
            title={`Digit ${digit}`}
          >
            {digit}
          </span>
        ))}
      </div>
      <p className="mt-2 text-[11px] text-muted-foreground">
        Last {visible.length} ticks · newest highlighted
      </p>
    </div>
  );
}
