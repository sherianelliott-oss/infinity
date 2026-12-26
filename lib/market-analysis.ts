/**
 * Live readings derived from the digit ring.
 *
 * Everything here works off the tick buffer the app already streams, so the
 * analyzers on the Strategy Matrix and the win rate the Lab scores a strategy
 * with are observations of the current window — not predictions.
 */

import { computeDigitStats } from './digit-stats';
import type { DigitStats } from './types';
import type { ContractMode } from './types';

export interface WindowStats extends DigitStats {
  window: number;
}

/** Digit stats over the last `window` ticks (falls back to all ticks). */
export function windowDigitStats(prices: number[], pipSize: number, window: number): WindowStats {
  const slice = window > 0 ? prices.slice(-window) : prices;
  return { ...computeDigitStats(slice, pipSize), window };
}

export function hottestDigit(percentages: number[]): number {
  let best = 0;
  for (let digit = 1; digit < 10; digit += 1) {
    if (percentages[digit] > percentages[best]) best = digit;
  }
  return best;
}

export function coldestDigit(percentages: number[]): number {
  let worst = 0;
  for (let digit = 1; digit < 10; digit += 1) {
    if (percentages[digit] < percentages[worst]) worst = digit;
  }
  return worst;
}

export interface OverUnderSignal {
  side: 'OVER' | 'UNDER';
  barrier: number;
  probability: number;
  label: string;
}

function sumRange(percentages: number[], from: number, to: number): number {
  let total = 0;
  for (let digit = from; digit <= to; digit += 1) total += percentages[digit] ?? 0;
  return total;
}

/** Strongest Over/Under barrier the observed window supports. */
export function overUnderSignal(percentages: number[]): OverUnderSignal {
  let best: OverUnderSignal = { side: 'UNDER', barrier: 9, probability: 0, label: '—' };

  for (let barrier = 0; barrier <= 8; barrier += 1) {
    const over = sumRange(percentages, barrier + 1, 9);
    if (over > best.probability) {
      best = { side: 'OVER', barrier, probability: over, label: `OVER ${barrier}` };
    }
  }
  for (let barrier = 1; barrier <= 9; barrier += 1) {
    const under = sumRange(percentages, 0, barrier - 1);
    if (under > best.probability) {
      best = { side: 'UNDER', barrier, probability: under, label: `UNDER ${barrier}` };
    }
  }

  return { ...best, label: `${best.label} · ${best.probability.toFixed(1)}%` };
}

export interface ParitySignal {
  even: number;
  odd: number;
  leader: 'EVEN' | 'ODD';
  label: string;
}

export function paritySignal(percentages: number[]): ParitySignal {
  let even = 0;
  let odd = 0;
  for (let digit = 0; digit < 10; digit += 1) {
    if (digit % 2 === 0) even += percentages[digit] ?? 0;
    else odd += percentages[digit] ?? 0;
  }
  const leader = even >= odd ? 'EVEN' : 'ODD';
  return { even, odd, leader, label: `${leader} ${Math.max(even, odd).toFixed(1)}%` };
}

/** Observed win rate of a contract, given the current digit distribution. */
export function winRateFor(contractMode: ContractMode, digit: number, percentages: number[]): number {
  switch (contractMode) {
    case 'DIGITMATCH':
      return percentages[digit] ?? 0;
    case 'DIGITDIFF':
      return 100 - (percentages[digit] ?? 0);
    case 'DIGITOVER':
      return sumRange(percentages, digit + 1, 9);
    case 'DIGITUNDER':
      return sumRange(percentages, 0, digit - 1);
    case 'DIGITEVEN':
      return paritySignal(percentages).even;
    case 'DIGITODD':
      return paritySignal(percentages).odd;
  }
}

/** Digit a strategy should fire with, resolving coldest/hottest rules live. */
export function resolveDigit(
  digit: number,
  rule: 'coldest' | 'hottest' | undefined,
  percentages: number[]
): number {
  if (rule === 'coldest') return coldestDigit(percentages);
  if (rule === 'hottest') return hottestDigit(percentages);
  return digit;
}

/** Consecutive-run reading used by the Even/Odd analyzer. */
export function parityRun(digits: number[]): { digit: number; length: number } | null {
  if (digits.length === 0) return null;
  const last = digits[digits.length - 1];
  let length = 1;
  for (let index = digits.length - 2; index >= 0; index -= 1) {
    if (digits[index] !== last) break;
    length += 1;
  }
  return { digit: last, length };
}
