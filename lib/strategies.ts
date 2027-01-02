/**
 * Strategy models for the Strategy Matrix and Strategy Lab.
 *
 * Built-in strategies are labelled models that ship with the console; lab
 * strategies are the ones the user builds in /lab and saves to this device.
 * Everything is stored in localStorage — there is no server for it.
 */

import type { ContractMode, TradeType } from './types';

export type StrategySource = 'gen' | 'lab';
export type StrategyTarget = 'dashboard' | 'auto' | 'bulk';

export interface LabSetups {
  customLadder: boolean;
  customRules: boolean;
  duoLegs: boolean;
  takeProfit: boolean;
  takeProfitValue: string;
  stopLoss: boolean;
  stopLossValue: string;
  autoDigitRun: boolean;
}

export interface Strategy {
  id: string;
  name: string;
  /** Badge shown next to the name: GEN BETA, GEN SIGMA or LAB. */
  badge: string;
  /** Human label for the contract family, e.g. "Over / Under". */
  type: string;
  market: string;
  /** Labelled win rate (built-ins) or the observed win rate (lab strategies). */
  winRate: string;
  rule: string;
  tradeType: TradeType;
  contractMode: ContractMode;
  /** Prediction digit the strategy fires with (ignored for Even/Odd). */
  digit: number;
  /** When set, the digit is read from the live ring at apply time. */
  digitRule?: 'coldest' | 'hottest';
  source: StrategySource;
  targets: StrategyTarget[];
  description?: string;
  setups?: LabSetups;
  savedAt?: number;
}

export const CONTRACT_LABELS: Record<ContractMode, string> = {
  DIGITMATCH: 'Matches',
  DIGITDIFF: 'Differs',
  DIGITOVER: 'Over',
  DIGITUNDER: 'Under',
  DIGITEVEN: 'Even',
  DIGITODD: 'Odd',
};

export function tradeTypeFor(contractMode: ContractMode): TradeType {
  switch (contractMode) {
    case 'DIGITEVEN':
    case 'DIGITODD':
      return 'even-odd';
    case 'DIGITMATCH':
    case 'DIGITDIFF':
      return 'matches-differs';
    default:
      return 'over-under';
  }
}

export function contractFamilyLabel(contractMode: ContractMode): string {
  switch (tradeTypeFor(contractMode)) {
    case 'even-odd':
      return 'Even / Odd';
    case 'matches-differs':
      return 'Matches / Differs';
    default:
      return 'Over / Under';
  }
}

/** Default setup block used by the Lab form. */
export function defaultSetups(): LabSetups {
  return {
    customLadder: false,
    customRules: false,
    duoLegs: false,
    takeProfit: true,
    takeProfitValue: '10',
    stopLoss: true,
    stopLossValue: '10',
    autoDigitRun: false,
  };
}

export const BUILT_IN_STRATEGIES: Strategy[] = [
  {
    id: 'safe-over-1',
    name: 'Safe Over 1',
    badge: 'GEN BETA',
    type: 'Over / Under',
    market: 'Volatility indices',
    winRate: '—',
    rule: 'Fire Over 1 when combined 0 + 1 frequency falls below 12% over a 100-tick window.',
    tradeType: 'over-under',
    contractMode: 'DIGITOVER',
    digit: 1,
    source: 'gen',
    targets: ['dashboard'],
  },
  {
    id: 'precision-under-8',
    name: 'Precision Under 8',
    badge: 'GEN BETA',
    type: 'Over / Under',
    market: 'Volatility 75 / 100',
    winRate: '80 – 83%',
    rule: 'Execute Under 8 the moment digit 8 registers as the coldest digit on the ring.',
    tradeType: 'over-under',
    contractMode: 'DIGITUNDER',
    digit: 8,
    source: 'gen',
    targets: ['dashboard'],
  },
  {
    id: 'cold-hit-differs',
    name: 'Cold-Hit Differs',
    badge: 'GEN SIGMA',
    type: 'Matches / Differs',
    market: 'Step / Jump indices',
    winRate: '88 – 91%',
    rule: 'Run Differs against the single coldest digit across a 500-tick moving window.',
    tradeType: 'matches-differs',
    contractMode: 'DIGITDIFF',
    digit: 0,
    digitRule: 'coldest',
    source: 'gen',
    targets: ['dashboard'],
  },
  {
    id: 'even-odd-momentum',
    name: 'Even/Odd Momentum',
    badge: 'GEN SIGMA',
    type: 'Even / Odd',
    market: 'All synthetic ticks',
    winRate: '76 – 79%',
    rule: 'Fire Even after four consecutive odd digits appear in the sequence history.',
    tradeType: 'even-odd',
    contractMode: 'DIGITEVEN',
    digit: 0,
    source: 'gen',
    targets: ['dashboard'],
  },
];

const LAB_KEY = 'infinity:lab-strategies';
const ACTIVE_KEY = 'infinity:active-strategy';

function readJson<T>(key: string): T | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function writeJson(key: string, value: unknown): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage full or blocked — the UI keeps working for this session.
  }
}

export function loadLabStrategies(): Strategy[] {
  const stored = readJson<Strategy[]>(LAB_KEY);
  if (!Array.isArray(stored)) return [];
  return stored.filter((strategy) => strategy && typeof strategy.id === 'string');
}

/** Insert or update a lab strategy, newest first. */
export function saveLabStrategy(strategy: Strategy): Strategy[] {
  const existing = loadLabStrategies().filter((item) => item.id !== strategy.id);
  const next = [{ ...strategy, savedAt: Date.now() }, ...existing].slice(0, 24);
  writeJson(LAB_KEY, next);
  return next;
}

export function deleteLabStrategy(id: string): Strategy[] {
  const next = loadLabStrategies().filter((item) => item.id !== id);
  writeJson(LAB_KEY, next);
  return next;
}

export function setActiveStrategy(strategy: Strategy): void {
  writeJson(ACTIVE_KEY, strategy);
}

export function getActiveStrategy(): Strategy | null {
  return readJson<Strategy>(ACTIVE_KEY);
}

export function getActiveStrategyId(): string | null {
  return getActiveStrategy()?.id ?? null;
}

export function clearActiveStrategy(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(ACTIVE_KEY);
  } catch {
    // ignore
  }
}

/** Clear everything this device stored for the console. */
export function clearStrategyStorage(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(LAB_KEY);
    window.localStorage.removeItem(ACTIVE_KEY);
    window.localStorage.removeItem('infinity:daily-goal');
    window.localStorage.removeItem('infinity:genai');
  } catch {
    // ignore
  }
}
