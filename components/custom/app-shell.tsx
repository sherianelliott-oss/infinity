'use client';

import type { ReactNode } from 'react';
import { AppNav } from './app-nav';

/**
 * Page shell for the console pages: dark neon backdrop, shared top navigation
 * and a titled header block. Scrolls inside the app's fixed mobile viewport,
 * like the other pages do.
 */
export function AppShell({
  title,
  subtitle,
  icon,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="relative min-h-dvh bg-[#07040d] text-slate-200 max-lg:h-dvh max-lg:overflow-y-auto">
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(900px_420px_at_12%_-8%,rgba(190,24,150,0.28),transparent),radial-gradient(760px_380px_at_88%_-4%,rgba(91,33,182,0.32),transparent),radial-gradient(600px_300px_at_50%_110%,rgba(20,184,166,0.12),transparent)]"
      />
      <div className="relative">
        <AppNav />
        <main className="mx-auto w-full max-w-6xl px-3 pb-16 pt-5 sm:px-5">
          <header className="mb-4 flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              {icon && <span className="mt-0.5 text-[#37e6c4]">{icon}</span>}
              <div>
                <h1 className="text-xl font-semibold tracking-tight text-white sm:text-2xl">{title}</h1>
                {subtitle && (
                  <p className="mt-1 max-w-3xl text-xs leading-relaxed text-fuchsia-200/60 sm:text-sm">
                    {subtitle}
                  </p>
                )}
              </div>
            </div>
            {actions}
          </header>
          <div className="space-y-3">{children}</div>
        </main>
      </div>
    </div>
  );
}
