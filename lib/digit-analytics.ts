import { getLastDigit } from './digit-stats';
import type { ClosedPosition } from '@/hooks/use-closed-positions';

/** A run of the same last digit. */
export interface DigitStreak {
  digit: number;
  length: number;
}

/** Everything the charts lab derives from a window of tick prices. */
export interface DigitAnalysis {
  totalTicks: number;
  counts: number[];
  percentages: number[];
  digits: number[];
  even: number;
  odd: number;
  /** Digits 5-9. */
  over: number;
  /** Digits 0-4. */
  under: number;
  /** Ticks that closed above the previous tick. */
  up: number;
  /** Ticks that closed below the previous tick. */
  down: number;
  /** Ticks that closed flat. */
  flat: number;
  high: number | null;
  low: number | null;
  average: number | null;
  range: number | null;
  lastDigit: number | null;
  currentStreak: DigitStreak | null;
  longestStreak: DigitStreak | null;
  /** Absolute change between consecutive ticks. */
  deltas: number[];
}

const EMPTY_ANALYSIS: DigitAnalysis = {
  totalTicks: 0,
  counts: new Array(10).fill(0),
  percentages: new Array(10).fill(0),
  digits: [],
  even: 0,
  odd: 0,
  over: 0,
  under: 0,
  up: 0,
  down: 0,
  flat: 0,
  high: null,
  low: null,
  average: null,
  range: null,
  lastDigit: null,
  currentStreak: null,
  longestStreak: null,
  deltas: [],
};

/**
 * Analyze a window of tick prices: digit counts, even/odd and over/under splits,
 * rise/fall counts, streaks and tick-to-tick deltas.
 */
export function analyzeDigits(prices: number[], pipSize: number): DigitAnalysis {
  if (prices.length === 0) return EMPTY_ANALYSIS;

  const digits = prices.map((price) => getLastDigit(price, pipSize));
  const counts = new Array(10).fill(0);
  for (const digit of digits) counts[digit]++;

  const totalTicks = digits.length;
  const percentages = counts.map((count) => (totalTicks > 0 ? (count / totalTicks) * 100 : 0));

  let even = 0;
  let over = 0;
  for (const digit of digits) {
    if (digit % 2 === 0) even++;
    if (digit >= 5) over++;
  }

  let up = 0;
  let down = 0;
  let flat = 0;
  const deltas: number[] = [];
  for (let i = 1; i < prices.length; i++) {
    const delta = prices[i] - prices[i - 1];
    deltas.push(Math.abs(delta));
    if (delta > 0) up++;
    else if (delta < 0) down++;
    else flat++;
  }

  let longestStreak: DigitStreak | null = null;
  let runDigit = digits[0];
  let runLength = 1;
  for (let i = 1; i < digits.length; i++) {
    if (digits[i] === runDigit) {
      runLength++;
    } else {
      if (!longestStreak || runLength > longestStreak.length) {
        longestStreak = { digit: runDigit, length: runLength };
      }
      runDigit = digits[i];
      runLength = 1;
    }
  }
  if (!longestStreak || runLength > longestStreak.length) {
    longestStreak = { digit: runDigit, length: runLength };
  }

  const lastDigit = digits[digits.length - 1];
  let currentLength = 1;
  for (let i = digits.length - 2; i >= 0; i--) {
    if (digits[i] !== lastDigit) break;
    currentLength++;
  }

  const high = Math.max(...prices);
  const low = Math.min(...prices);

  return {
    totalTicks,
    counts,
    percentages,
    digits,
    even,
    odd: totalTicks - even,
    over,
    under: totalTicks - over,
    up,
    down,
    flat,
    high,
    low,
    average: prices.reduce((sum, price) => sum + price, 0) / totalTicks,
    range: high - low,
    lastDigit,
    currentStreak: { digit: lastDigit, length: currentLength },
    longestStreak,
    deltas,
  };
}

/** One time slice of the digit-frequency-over-time heatmap. */
export interface DigitTimelineBucket {
  label: string;
  percentages: number[];
  totalTicks: number;
}

/**
 * Split the window into equal time slices and compute the digit mix of each, so
 * the heatmap shows how digit frequencies drift over time.
 */
export function digitFrequencyTimeline(
  prices: number[],
  pipSize: number,
  bucketCount = 8
): DigitTimelineBucket[] {
  if (prices.length < bucketCount * 2) return [];

  const size = Math.floor(prices.length / bucketCount);
  const buckets: DigitTimelineBucket[] = [];

  for (let bucket = 0; bucket < bucketCount; bucket++) {
    const start = bucket * size;
    const end = bucket === bucketCount - 1 ? prices.length : start + size;
    const slice = prices.slice(start, end);
    const counts = new Array(10).fill(0);
    for (const price of slice) counts[getLastDigit(price, pipSize)]++;

    buckets.push({
      label: `${start + 1}–${end}`,
      totalTicks: slice.length,
      percentages: counts.map((count) => (slice.length > 0 ? (count / slice.length) * 100 : 0)),
    });
  }

  return buckets;
}

/** Cumulative realised P/L over closed contracts. */
export interface ProfitPoint {
  time: number;
  value: number;
}

export interface TradingSummary {
  points: ProfitPoint[];
  totalProfit: number;
  wins: number;
  losses: number;
  winRate: number;
  best: number;
  worst: number;
  contracts: number;
}

export function summarizeClosedPositions(positions: ClosedPosition[]): TradingSummary {
  const ordered = [...positions].sort((a, b) => a.sell_time - b.sell_time);
  const points: ProfitPoint[] = [];
  let running = 0;
  let wins = 0;
  let losses = 0;
  let best = 0;
  let worst = 0;

  for (const position of ordered) {
    const profit = position.sell_price - position.buy_price;
    running += profit;
    points.push({ time: position.sell_time, value: running });
    if (profit > 0) wins++;
    else if (profit < 0) losses++;
    best = Math.max(best, profit);
    worst = Math.min(worst, profit);
  }

  return {
    points,
    totalProfit: running,
    wins,
    losses,
    winRate: ordered.length > 0 ? (wins / ordered.length) * 100 : 0,
    best,
    worst,
    contracts: ordered.length,
  };
}

/**
 * A categorical colour for a last digit, stable across light and dark themes.
 * Digits are evenly spaced around the hue wheel so neighbours stay distinct.
 */
export function digitColor(digit: number, alpha = 1): string {
  return `hsl(${(digit * 36 + 12) % 360} 72% 52% / ${alpha})`;
}
