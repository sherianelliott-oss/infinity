'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Bot, LayoutDashboard, ListOrdered, Settings2, ShieldCheck, Users, Wallet } from 'lucide-react';
import { cn } from '@/lib/utils';

const NAV_ITEMS = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/bulk-trader', label: 'Bulk Trader', icon: Bot },
  { href: '/reports', label: 'Positions', icon: ListOrdered },
  { href: '/account-management', label: 'Accounts', icon: Users },
  { href: '/transfer', label: 'Transfer', icon: Wallet },
  { href: '/admin', label: 'Admin', icon: ShieldCheck },
] as const;

/** Account navigation shown under the header on every page. */
export function AppNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Account navigation"
      className="flex items-center gap-1 overflow-x-auto border-t border-border/50 px-3 py-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {NAV_ITEMS.map((item) => {
        const active = pathname === item.href;
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors',
              active
                ? 'bg-gradient-to-r from-cyan-400 to-indigo-500 font-bold text-slate-950 shadow-[0_4px_16px_-6px_rgb(34_211_238/0.6)]'
                : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground'
            )}
          >
            <Icon className="h-3.5 w-3.5" />
            {item.label}
          </Link>
        );
      })}
      <span className="ml-auto hidden shrink-0 items-center gap-1 pl-2 text-[10px] uppercase tracking-widest text-muted-foreground/60 sm:inline-flex">
        <Settings2 className="h-3 w-3" />
        Infinity AI
      </span>
    </nav>
  );
}
