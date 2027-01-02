'use client';

/**
 * Small neon primitives shared by the console pages (Account, Strategies,
 * Journal, Lab). They are deliberately self-contained: the console pages keep
 * their dark neon look regardless of the light/dark app theme.
 */

import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/utils';

export function Panel({
  label,
  icon,
  action,
  children,
  className,
}: {
  label?: ReactNode;
  icon?: ReactNode;
  action?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        'rounded-2xl border border-fuchsia-400/20 bg-[#140a1c]/70 shadow-[0_0_40px_-24px_rgba(255,47,176,0.8)] backdrop-blur',
        className
      )}
    >
      {(label || action) && (
        <div className="flex items-center justify-between gap-3 border-b border-fuchsia-400/15 px-4 py-2.5">
          <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-fuchsia-200/70">
            {icon}
            {label}
          </p>
          {action}
        </div>
      )}
      <div className="px-4 py-4">{children}</div>
    </section>
  );
}

export function PanelRow({
  icon,
  title,
  subtitle,
  right,
  children,
  className,
}: {
  icon?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  right?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'rounded-xl border border-white/5 bg-white/[0.02] px-3 py-3 transition-colors hover:border-fuchsia-400/30',
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          {icon && <span className="mt-0.5 text-[#37e6c4]">{icon}</span>}
          <div className="min-w-0">
            <p className="text-[13px] font-semibold uppercase tracking-wide text-slate-100">{title}</p>
            {subtitle && <p className="mt-1 text-xs leading-relaxed text-slate-400">{subtitle}</p>}
          </div>
        </div>
        {right && <div className="shrink-0">{right}</div>}
      </div>
      {children}
    </div>
  );
}

export function NeonSwitch({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors disabled:opacity-40',
        checked ? 'border-[#37e6c4]/70 bg-[#37e6c4]/30' : 'border-white/15 bg-white/10'
      )}
    >
      <span
        className={cn(
          'ml-0.5 h-4 w-4 rounded-full transition-transform',
          checked ? 'translate-x-5 bg-[#37e6c4]' : 'translate-x-0 bg-slate-300'
        )}
      />
    </button>
  );
}

const CHIP_TONES = {
  teal: 'border-[#37e6c4]/40 bg-[#37e6c4]/10 text-[#7ff3dd]',
  magenta: 'border-[#ff4fd8]/40 bg-[#ff4fd8]/10 text-[#ff9fe8]',
  amber: 'border-amber-300/40 bg-amber-300/10 text-amber-200',
  muted: 'border-white/10 bg-white/[0.04] text-slate-300',
} as const;

export function Chip({
  children,
  tone = 'muted',
  className,
}: {
  children: ReactNode;
  tone?: keyof typeof CHIP_TONES;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em]',
        CHIP_TONES[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

const BUTTON_TONES = {
  teal: 'border-[#37e6c4]/50 bg-[#37e6c4]/15 text-[#8ff5e2] hover:bg-[#37e6c4]/25',
  magenta: 'border-[#ff4fd8]/50 bg-[#ff4fd8]/15 text-[#ffb0ec] hover:bg-[#ff4fd8]/25',
  ghost: 'border-white/15 bg-white/[0.03] text-slate-200 hover:bg-white/[0.08]',
} as const;

export function NeonButton({
  tone = 'ghost',
  className,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { tone?: keyof typeof BUTTON_TONES }) {
  return (
    <button
      className={cn(
        'inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] transition-colors disabled:cursor-not-allowed disabled:opacity-40',
        BUTTON_TONES[tone],
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function Field({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
        {label}
      </span>
      {children}
    </label>
  );
}

/** Shared input styling for the console pages. */
export const neonInputClass =
  'w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 outline-none transition-colors focus:border-[#37e6c4]/60 focus:ring-1 focus:ring-[#37e6c4]/30';
