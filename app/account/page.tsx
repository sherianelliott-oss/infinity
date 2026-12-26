'use client';

import { useEffect, useState } from 'react';
import { useTheme } from 'next-themes';
import { toast } from 'sonner';
import {
  BookOpen,
  KeyRound,
  LogOut,
  PlugZap,
  Sparkles,
  Trash2,
  UserPlus,
  Wallet,
} from 'lucide-react';
import { AppShell } from '@/components/custom/app-shell';
import {
  Chip,
  Field,
  NeonButton,
  NeonSwitch,
  Panel,
  PanelRow,
  neonInputClass,
} from '@/components/custom/neon';
import { InfinityGuide } from '@/components/account/infinity-guide';
import { useDerivWSContext } from '@/components/custom/deriv-ws-provider';
import { useAppTranslations } from '@/components/custom/i18n-provider';
import { LANGUAGE_LOCALES } from '@/lib/i18n';
import { clearStrategyStorage } from '@/lib/strategies';
import { cn } from '@/lib/utils';

const GEN_AI_KEY = 'infinity:genai';
const APPEARANCE_OPTIONS = ['light', 'dark', 'system'] as const;

export default function AccountPage() {
  const { isConnected, auth } = useDerivWSContext();
  const { theme, setTheme } = useTheme();
  const { currentLang } = useAppTranslations();
  const numberLocale = LANGUAGE_LOCALES[currentLang];
  const [mounted, setMounted] = useState(false);
  const [genAi, setGenAi] = useState(true);

  const account = auth.activeAccount;
  const isAuthenticated = auth.authState === 'authenticated';
  const demoAccount = auth.accounts.find((item) => item.account_type === 'demo') ?? null;
  const appearance = mounted && (theme === 'light' || theme === 'dark') ? theme : 'system';

  useEffect(() => {
    setMounted(true);
    try {
      setGenAi(window.localStorage.getItem(GEN_AI_KEY) !== 'false');
    } catch {
      // storage blocked — keep the default
    }
  }, []);

  const toggleGenAi = (next: boolean) => {
    setGenAi(next);
    try {
      window.localStorage.setItem(GEN_AI_KEY, String(next));
    } catch {
      // storage blocked — the toggle still applies for this session
    }
    toast.success(next ? 'Gen AI assistant on' : 'Gen AI assistant off', {
      description: next
        ? 'The live analyzers are back on the Strategy Matrix.'
        : 'The Strategy Matrix hides its live analyzers.',
    });
  };

  const handleDemo = async () => {
    if (!demoAccount) {
      toast.info('No demo account on this login', {
        description: 'Create a demo account on Deriv and sign in again.',
      });
      return;
    }
    if (account?.account_id === demoAccount.account_id) {
      toast.info('Already on the demo account');
      return;
    }
    await auth.switchAccount(demoAccount.account_id);
    toast.success('Switched to the demo account');
  };

  const handleDelete = () => {
    const confirmed = window.confirm(
      'Clear this device? Your Deriv account is not touched — only the local session and saved strategies are removed.'
    );
    if (!confirmed) return;
    clearStrategyStorage();
    auth.logout();
    toast.success('Local data cleared');
  };

  const formatBalance = (balance: string, currency: string) =>
    `${Number(balance).toLocaleString(numberLocale, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })} ${currency}`;

  return (
    <AppShell
      title="Account"
      subtitle="Link your Deriv account, learn every contract the console fires and tune the interface."
      icon={<Wallet className="h-5 w-5" />}
    >
      <Panel label="Connection" icon={<PlugZap className="h-3.5 w-3.5" />}>
        <div className="flex flex-wrap items-center gap-2">
          <Chip tone={isConnected ? 'teal' : 'muted'}>
            <span
              className={cn(
                'h-1.5 w-1.5 rounded-full',
                isConnected ? 'animate-pulse bg-[#37e6c4]' : 'bg-slate-500'
              )}
            />
            Gateway
          </Chip>
          <Chip tone={isConnected ? 'teal' : 'muted'}>
            Feed {isConnected ? 'live' : 'idle'}
          </Chip>
          <Chip tone={isAuthenticated ? 'magenta' : 'muted'}>
            {isAuthenticated ? 'Authorised session' : 'Public session'}
          </Chip>
        </div>
        <p className="mt-2 text-xs text-slate-400">
          {isConnected
            ? 'The console is streaming ticks from the Deriv gateway.'
            : 'Waiting for the Deriv gateway. Market data resumes automatically.'}
        </p>
      </Panel>

      <Panel label="Gen AI & Appearance" icon={<Sparkles className="h-3.5 w-3.5" />}>
        <div className="space-y-2">
          <PanelRow
            icon={<Sparkles className="h-4 w-4" />}
            title="Gen AI Assistant"
            subtitle="Runs the live analyzers on the Strategy Matrix — the scout that reads the tick set."
            right={
              <NeonSwitch checked={genAi} onChange={toggleGenAi} label="Gen AI Assistant" />
            }
          />
          <PanelRow
            icon={<Sparkles className="h-4 w-4" />}
            title="Appearance"
            subtitle="Light, dark, or follow the system."
            right={
              <div className="flex rounded-lg border border-white/10 bg-black/30 p-0.5">
                {APPEARANCE_OPTIONS.map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setTheme(option)}
                    className={cn(
                      'rounded-md px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.1em] transition-colors',
                      appearance === option
                        ? 'bg-[#37e6c4]/20 text-[#8ff5e2]'
                        : 'text-slate-400 hover:text-white'
                    )}
                  >
                    {option}
                  </button>
                ))}
              </div>
            }
          />
        </div>
      </Panel>

      <Panel
        label="Deriv API token"
        icon={<KeyRound className="h-3.5 w-3.5" />}
        action={
          <Chip tone={isAuthenticated ? 'teal' : 'muted'}>
            {isAuthenticated && account ? account.account_id : 'Not connected'}
          </Chip>
        }
      >
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/5 bg-white/[0.02] px-3 py-2.5">
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-300">
              <UserPlus className="h-3.5 w-3.5 text-[#37e6c4]" />
              Create user account
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] uppercase tracking-[0.12em] text-slate-400">owner</span>
              <Chip tone={isAuthenticated ? 'teal' : 'muted'}>
                {isAuthenticated ? 'Set' : 'Unset'}
              </Chip>
              {!isAuthenticated && (
                <NeonButton
                  tone="teal"
                  onClick={() => void auth.signUp()}
                  disabled={auth.authState === 'authenticating'}
                >
                  Create
                </NeonButton>
              )}
            </div>
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            <Field label="Login ID">
              <input
                className={neonInputClass}
                value={account?.account_id ?? '—'}
                readOnly
                aria-label="Login ID"
              />
            </Field>
            <Field label="Balance">
              <input
                className={neonInputClass}
                value={account ? formatBalance(account.balance, account.currency) : '—'}
                readOnly
                aria-label="Balance"
              />
            </Field>
          </div>

          {isAuthenticated && account ? (
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#37e6c4]/30 bg-[#37e6c4]/5 px-3 py-2.5">
              <span
                className={cn(
                  'text-[11px] font-semibold uppercase tracking-[0.14em]',
                  account.account_type === 'demo' ? 'text-orange-400' : 'text-emerald-400'
                )}
              >
                {account.account_type === 'demo' ? 'Demo account' : 'Real account'}
              </span>
              <span className="text-sm font-bold text-white">
                {formatBalance(account.balance, account.currency)}
              </span>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/5 bg-white/[0.02] px-3 py-2.5">
              <p className="text-xs text-slate-400">
                Sign in with Deriv to trade and to fill the Journal.
              </p>
              <NeonButton
                tone="teal"
                onClick={() => void auth.login()}
                disabled={auth.authState === 'authenticating'}
              >
                {auth.authState === 'authenticating' ? 'Connecting…' : 'Log in'}
              </NeonButton>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <NeonButton onClick={() => void handleDemo()} disabled={!isAuthenticated}>
              Demo account
            </NeonButton>
            <NeonButton onClick={auth.logout} disabled={!isAuthenticated}>
              <LogOut className="h-3 w-3" />
              Disconnect
            </NeonButton>
            <NeonButton onClick={auth.logout} disabled={!isAuthenticated}>
              <LogOut className="h-3 w-3" />
              Log out
            </NeonButton>
            <NeonButton tone="magenta" onClick={handleDelete} disabled={!isAuthenticated}>
              <Trash2 className="h-3 w-3" />
              Delete account
            </NeonButton>
          </div>
        </div>
      </Panel>

      <Panel
        label="Infinity guide"
        icon={<BookOpen className="h-3.5 w-3.5" />}
        action={<span className="text-[10px] uppercase tracking-[0.12em] text-slate-500">Tap to open</span>}
      >
        <InfinityGuide />
      </Panel>
    </AppShell>
  );
}
