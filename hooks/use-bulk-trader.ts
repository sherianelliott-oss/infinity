'use client';

import { useCallback, useRef, useState } from 'react';
import type { DerivWS } from '@deriv/core';
import { MAX_RECOVERY_MULTIPLIER } from '@/lib/risk';
import type { ContractMode } from '@/lib/types';

export type BulkStatus = 'idle' | 'running' | 'finished' | 'stopped' | 'error';

export interface BulkTraderConfig {
  symbol: string;
  contractType: ContractMode;
  digit: number;
  baseStake: number;
  duration: number;
  multiplier: number;
  tradeCount: number;
  /** 0 disables the guard. */
  takeProfit: number;
  /** 0 disables the guard. */
  stopLoss: number;
  currency: string;
}

export interface BulkTradeLogEntry {
  index: number;
  contractId: number;
  stake: number;
  profit: number;
  status: 'won' | 'lost';
}

interface UseBulkTraderParams {
  ws: DerivWS | null;
  isConnected: boolean;
  isAuthenticated: boolean;
}

const round2 = (value: number) => Math.round(value * 100) / 100;

/** Wait for a purchased contract to close and return its final contract payload. */
function waitForContractClose(ws: DerivWS, contractId: number): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    let settled = false;
    let unsubscribe: (() => Promise<void>) | null = null;

    const finish = (fn: () => void) => {
      if (settled) return;
      settled = true;
      unsubscribe?.();
      fn();
    };

    ws.subscribe({ proposal_open_contract: 1, contract_id: contractId }, (data) => {
      const error = data.error as Record<string, string> | undefined;
      if (error) {
        finish(() => reject(new Error(error.message || 'Contract subscription failed')));
        return;
      }
      const contract = data.proposal_open_contract as Record<string, unknown> | undefined;
      if (!contract) return;
      const isClosed =
        !!contract.is_sold ||
        !!contract.is_expired ||
        (typeof contract.status === 'string' && contract.status !== 'open');
      if (isClosed) finish(() => resolve(contract));
    })
      .then((sub) => {
        if (settled) {
          sub.unsubscribe();
          return;
        }
        unsubscribe = sub.unsubscribe;
      })
      .catch((err) => finish(() => reject(err instanceof Error ? err : new Error('Subscription failed'))));
  });
}

export function useBulkTrader({ ws, isConnected, isAuthenticated }: UseBulkTraderParams) {
  const [status, setStatus] = useState<BulkStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const [stopReason, setStopReason] = useState<string | null>(null);
  const [completed, setCompleted] = useState(0);
  const [wins, setWins] = useState(0);
  const [losses, setLosses] = useState(0);
  const [pnl, setPnl] = useState(0);
  const [currentStake, setCurrentStake] = useState(0);
  const [logs, setLogs] = useState<BulkTradeLogEntry[]>([]);

  const runningRef = useRef(false);
  const stopRef = useRef(false);

  const reset = useCallback(() => {
    if (runningRef.current) return;
    setStatus('idle');
    setError(null);
    setStopReason(null);
    setCompleted(0);
    setWins(0);
    setLosses(0);
    setPnl(0);
    setCurrentStake(0);
    setLogs([]);
  }, []);

  const stop = useCallback(() => {
    stopRef.current = true;
  }, []);

  const start = useCallback(
    async (config: BulkTraderConfig) => {
      if (!ws || !isConnected) {
        setError('Not connected to Deriv. Please wait for the connection and try again.');
        setStatus('error');
        return;
      }
      if (!isAuthenticated) {
        setError('Log in to your Deriv account before running the Bulk Trader.');
        setStatus('error');
        return;
      }
      if (runningRef.current) return;
      if (!config.symbol) {
        setError('Select a market first.');
        setStatus('error');
        return;
      }
      if (!(config.baseStake > 0)) {
        setError('Enter a stake greater than 0.');
        setStatus('error');
        return;
      }
      if (!(config.tradeCount >= 1)) {
        setError('Number of trades must be at least 1.');
        setStatus('error');
        return;
      }
      if (!(config.duration >= 1)) {
        setError('Duration must be at least 1 tick.');
        setStatus('error');
        return;
      }

      runningRef.current = true;
      stopRef.current = false;
      setStatus('running');
      setError(null);
      setStopReason(null);
      setCompleted(0);
      setWins(0);
      setLosses(0);
      setPnl(0);
      setLogs([]);

      let stake = round2(config.baseStake);
      let runPnl = 0;
      let done = 0;
      let won = 0;
      let lost = 0;
      let reason: string | null = null;
      const multiplier = Math.min(MAX_RECOVERY_MULTIPLIER, Math.max(2, config.multiplier));

      try {
        for (let i = 0; i < config.tradeCount; i++) {
          if (stopRef.current) {
            reason = 'Stopped by user';
            break;
          }
          if (config.takeProfit > 0 && runPnl >= config.takeProfit) {
            reason = 'Take Profit reached';
            break;
          }
          if (config.stopLoss > 0 && runPnl <= -config.stopLoss) {
            reason = 'Stop Loss reached';
            break;
          }

          setCurrentStake(stake);
          const needsBarrier =
            config.contractType !== 'DIGITEVEN' && config.contractType !== 'DIGITODD';

          const proposalResp = await ws.send<Record<string, any>>({
            proposal: 1,
            amount: stake,
            basis: 'stake',
            contract_type: config.contractType,
            currency: config.currency,
            underlying_symbol: config.symbol,
            duration: config.duration,
            duration_unit: 't',
            ...(needsBarrier ? { barrier: String(config.digit) } : {}),
          });
          if (proposalResp.error) {
            throw new Error(proposalResp.error.message || 'Could not fetch a proposal');
          }
          const proposal = proposalResp.proposal;
          if (!proposal?.id) throw new Error('Could not fetch a proposal');

          const buyResp = await ws.send<Record<string, any>>({
            buy: proposal.id,
            price: String(proposal.ask_price),
          });
          if (buyResp.error) {
            throw new Error(buyResp.error.message || 'Purchase failed');
          }
          const contractId = Number(buyResp.buy?.contract_id);
          if (!contractId) throw new Error('Purchase failed');

          const contract = await waitForContractClose(ws, contractId);
          const rawProfit =
            contract.profit !== undefined
              ? Number(contract.profit)
              : Number(contract.sell_price) - Number(contract.buy_price);
          const profit = Number.isFinite(rawProfit) ? round2(rawProfit) : 0;

          runPnl = round2(runPnl + profit);
          done += 1;
          if (profit >= 0) won += 1;
          else lost += 1;

          setPnl(runPnl);
          setCompleted(done);
          setWins(won);
          setLosses(lost);
          setLogs((prev) =>
            [
              {
                index: done,
                contractId,
                stake,
                profit,
                status: profit >= 0 ? ('won' as const) : ('lost' as const),
              },
              ...prev,
            ].slice(0, 50)
          );

          // Martingale recovery: multiply after a loss (capped at 7x base),
          // return to the base stake after a win.
          if (profit < 0) {
            stake = Math.min(
              round2(stake * multiplier),
              round2(config.baseStake * MAX_RECOVERY_MULTIPLIER)
            );
          } else {
            stake = round2(config.baseStake);
          }
        }

        if (!reason && done >= config.tradeCount) reason = 'All trades completed';
        setStopReason(reason);
        setStatus(stopRef.current ? 'stopped' : 'finished');
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Bulk trading failed');
        setStatus('error');
      } finally {
        runningRef.current = false;
      }
    },
    [ws, isConnected, isAuthenticated]
  );

  return {
    status,
    error,
    stopReason,
    completed,
    wins,
    losses,
    pnl,
    currentStake,
    logs,
    start,
    stop,
    reset,
    isRunning: status === 'running',
  };
}
