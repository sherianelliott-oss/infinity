// Shared risk / strategy constants for manual and automated digit trading.

/** Highest recovery multiplier allowed for Martingale / Stake Bare. */
export const MAX_RECOVERY_MULTIPLIER = 7;

/** Multipliers offered in the strategy controls (capped at 7x). */
export const RECOVERY_MULTIPLIERS = [2, 3, 4, 5, 6, 7];

export type StakeMode = 'standard' | 'stake-bare';

/** Clamp an arbitrary multiplier into the allowed recovery range. */
export function clampRecoveryMultiplier(value: number): number {
  if (!Number.isFinite(value)) return 2;
  return Math.min(MAX_RECOVERY_MULTIPLIER, Math.max(2, value));
}

/** Format a signed money amount, e.g. "+12.50 USD" / "-4.00 USD". */
export function formatSignedMoney(value: number, currency = 'USD'): string {
  const sign = value > 0 ? '+' : value < 0 ? '-' : '';
  return `${sign}${Math.abs(value).toFixed(2)} ${currency}`;
}
