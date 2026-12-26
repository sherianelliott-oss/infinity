'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BookOpen,
  FlaskConical,
  Infinity as InfinityIcon,
  Layers,
  LayoutDashboard,
  Settings,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useDerivWSContext } from '@/components/custom/deriv-ws-provider';
import { useAppTranslations } from '@/components/custom/i18n-provider';
import { LANGUAGE_LOCALES } from '@/lib/i18n';

const NAV_LINKS = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/lab', label: 'Lab', icon: FlaskConical },
  { href: '/journal', label: 'Journal', icon: BookOpen },
  { href: '/strategies', label: 'Strategies', icon: Layers },
  { href: '/account', label: 'Account', icon: Settings },
];

/**
 * Top console navigation shared by the Account, Strategies, Journal and Lab
 * pages. It only links to pages that exist in this app — the reference console
 * also listed Chart, Auto Trader, Bulk Trader, Admin Panel and Logging, which
 * this build does not have.
 */
export function AppNav({ sticky = true }: { sticky?: boolean }) {
  const pathname = usePathname();
  const { isConnected, auth } = useDerivWSContext();
  const { currentLang } = useAppTranslations();
  const account = auth.activeAccount;
  const numberLocale = LANGUAGE_LOCALES[currentLang];
  const activeLinkRef = useRef<HTMLAnchorElement | null>(null);

  // The link row scrolls horizontally on narrow screens — keep the current
  // page's link in view so the nav never hides where the user is.
  useEffect(() => {
    activeLinkRef.current?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }, [pathname]);

  return (
    <header
      className={cn(
        'z-40 border-b border-fuchsia-500/25 bg-[#0a0511]/95 backdrop-blur',
        sticky && 'sticky top-0'
      )}
    >
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center gap-2 px-3 sm:gap-3 sm:px-5">
        <Link href="/" className="flex shrink-0 items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-full border border-fuchsia-400/50 bg-[#1b0b26] text-[#37e6c4]">
            <InfinityIcon className="h-4 w-4" />
          </span>
          <span className="hidden text-[15px] font-semibold tracking-tight text-white sm:block">
            Infinity AI
          </span>
        </Link>

        <Link
          href="/account"
          className="hidden shrink-0 items-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1 transition-colors hover:border-fuchsia-400/40 sm:flex"
        >
          {account ? (
            <span className="text-left leading-tight">
              <span
                className={cn(
                  'block text-[10px] font-semibold uppercase tracking-wide',
                  account.account_type === 'demo' ? 'text-orange-400' : 'text-emerald-400'
                )}
              >
                {account.account_type === 'demo' ? 'Demo account' : 'Real account'}
              </span>
              <span className="block text-[12px] font-bold text-white">
                {Number(account.balance).toLocaleString(numberLocale, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}{' '}
                {account.currency}
              </span>
            </span>
          ) : (
            <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-300">
              {auth.authState === 'authenticating' ? 'Connecting…' : 'Not connected'}
            </span>
          )}
        </Link>

        <nav className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto">
          {NAV_LINKS.map(({ href, label, icon: Icon }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                ref={active ? activeLinkRef : undefined}
                className={cn(
                  'flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12px] font-medium transition-colors',
                  active
                    ? 'bg-[#37e6c4]/15 text-[#8ff5e2]'
                    : 'text-slate-300 hover:bg-white/[0.06] hover:text-white'
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </Link>
            );
          })}
        </nav>

        <span
          className={cn(
            'hidden shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] sm:inline-flex',
            isConnected
              ? 'border-emerald-400/40 bg-emerald-400/10 text-emerald-300'
              : 'border-white/15 bg-white/[0.04] text-slate-400'
          )}
        >
          <span
            className={cn(
              'h-1.5 w-1.5 rounded-full',
              isConnected ? 'animate-pulse bg-emerald-400' : 'bg-slate-500'
            )}
          />
          {isConnected ? 'Live' : 'Offline'}
        </span>
      </div>
    </header>
  );
}
