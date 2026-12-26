'use client';

import { Localize } from '@deriv-com/translations';
import { LogIn, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Header } from '@/components/custom/header';
import { ThemeToggle } from '@/components/custom/theme-toggle';
import { Footer } from '@/components/custom/footer';
import { useDerivWSContext } from '@/components/custom/deriv-ws-provider';
import { useLogoSrc } from '@/components/custom/logo-src-provider';

/** Standard page frame: header + account navigation + centered content + footer. */
export function PageShell({ children }: { children: React.ReactNode }) {
  const logoSrc = useLogoSrc();
  const { auth } = useDerivWSContext();
  const { authState, accounts, activeAccount, login, signUp, logout, switchAccount } = auth;

  return (
    <main className="flex flex-col bg-transparent max-lg:h-dvh max-lg:overflow-y-auto lg:min-h-dvh">
      <Header
        authState={authState}
        accounts={accounts}
        activeAccount={activeAccount}
        onLogin={login}
        onSignUp={signUp}
        onLogout={logout}
        onSwitchAccount={switchAccount}
        logoSrc={logoSrc}
        actions={<ThemeToggle />}
      />
      <div className="flex-1 w-full max-w-5xl mx-auto px-3 py-4 sm:px-4 sm:py-6 pb-14">
        {children}
      </div>
      <div className="fixed bottom-0 left-0 right-0 border-t border-border/60 bg-background/70 py-2 text-center backdrop-blur-md">
        <Footer />
      </div>
    </main>
  );
}

/** Card shown on login-gated pages when the visitor is signed out. */
export function LoginRequired({ feature }: { feature: string }) {
  const { auth } = useDerivWSContext();
  const isAuthenticating = auth.authState === 'authenticating';

  if (isAuthenticating) {
    return (
      <Card className="infinity-card mx-auto max-w-md rounded-2xl border-border/70 bg-card/80 backdrop-blur">
        <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          <p className="text-sm text-muted-foreground">
            <Localize i18n_default_text="Logging in..." />
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="infinity-card mx-auto max-w-md rounded-2xl border-border/70 bg-card/80 backdrop-blur">
      <CardContent className="flex flex-col items-center gap-4 py-10 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-400 to-indigo-500 text-slate-950 shadow-[0_6px_20px_-6px_rgb(34_211_238/0.7)]">
          <LogIn className="h-5 w-5" />
        </div>
        <div className="space-y-1">
          <h2 className="text-lg font-bold text-foreground">
            <Localize i18n_default_text="Log in to your Deriv account" />
          </h2>
          <p className="text-sm text-muted-foreground">
            {feature}{' '}
            <Localize i18n_default_text="connects to your live Deriv account." />
          </p>
        </div>
        <div className="flex w-full flex-col gap-2 sm:flex-row">
          <Button
            className="h-11 flex-1 rounded-xl bg-gradient-to-r from-cyan-400 to-indigo-500 font-semibold text-slate-950 hover:brightness-110"
            onClick={() => auth.login()}
            disabled={isAuthenticating}
          >
            <Localize i18n_default_text="Log in" />
          </Button>
          <Button
            variant="outline"
            className="h-11 flex-1 rounded-xl border-border/70 bg-card/60"
            onClick={() => auth.signUp()}
          >
            <UserPlus className="mr-1.5 h-4 w-4" />
            <Localize i18n_default_text="Sign up" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
