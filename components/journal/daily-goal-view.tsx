'use client';

import { useEffect, useMemo, useState } from 'react';
import { Field, neonInputClass } from '@/components/custom/neon';
import { cn } from '@/lib/utils';
import type { ClosedPosition } from '@/hooks/use-closed-positions';

const GOAL_KEY = 'infinity:daily-goal';

/** Today's realised profit measured against a goal the user sets. */
export function DailyGoalView({
  closedPositions,
  currency,
}: {
  closedPositions: ClosedPosition[];
  currency: string;
}) {
  const [goal, setGoal] = useState('50');

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(GOAL_KEY);
      if (stored) setGoal(stored);
    } catch {
      // storage blocked — keep the default
    }
  }, []);

  const updateGoal = (value: string) => {
    setGoal(value);
    try {
      window.localStorage.setItem(GOAL_KEY, value);
    } catch {
      // storage blocked — the goal still applies for this session
    }
  };

  const realized = useMemo(() => {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const startSeconds = start.getTime() / 1000;
    return closedPositions
      .filter((position) => position.sell_time >= startSeconds)
      .reduce((total, position) => total + (position.sell_price - position.buy_price), 0);
  }, [closedPositions]);

  const goalValue = Number(goal) || 0;
  const progress = goalValue > 0 ? Math.max(0, Math.min(100, (realized / goalValue) * 100)) : 0;
  const remaining = Math.max(0, goalValue - realized);
  const met = goalValue > 0 && realized >= goalValue;

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-white/8 bg-white/[0.02] px-3 py-3">
          <p className="text-[10px] uppercase tracking-[0.14em] text-slate-500">Realised today</p>
          <p
            className={cn(
              'mt-1 text-lg font-semibold',
              realized >= 0 ? 'text-emerald-400' : 'text-rose-400'
            )}
          >
            {realized >= 0 ? '+' : ''}
            {realized.toFixed(2)} {currency}
          </p>
        </div>
        <div className="rounded-xl border border-white/8 bg-white/[0.02] px-3 py-3">
          <p className="text-[10px] uppercase tracking-[0.14em] text-slate-500">Daily goal</p>
          <p className="mt-1 text-lg font-semibold text-white">
            {goalValue.toFixed(2)} {currency}
          </p>
        </div>
        <div className="rounded-xl border border-white/8 bg-white/[0.02] px-3 py-3">
          <p className="text-[10px] uppercase tracking-[0.14em] text-slate-500">
            {met ? 'Goal met' : 'Remaining'}
          </p>
          <p className={cn('mt-1 text-lg font-semibold', met ? 'text-emerald-400' : 'text-slate-200')}>
            {met ? 'Reached' : `${remaining.toFixed(2)} ${currency}`}
          </p>
        </div>
      </div>

      <div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#37e6c4] to-[#ff4fd8] transition-[width]"
            style={{ width: `${progress}%` }}
          />
        </div>
        <p className="mt-1.5 text-[11px] text-slate-500">{progress.toFixed(0)}% of the daily goal</p>
      </div>

      <div className="max-w-[220px]">
        <Field label={`Goal (${currency})`}>
          <input
            type="number"
            min={0}
            step="0.01"
            value={goal}
            onChange={(event) => updateGoal(event.target.value)}
            aria-label="Daily goal"
            className={cn(neonInputClass, 'text-xs')}
          />
        </Field>
      </div>
    </div>
  );
}
