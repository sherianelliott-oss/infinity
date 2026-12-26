'use client';

import { useState, useMemo, useCallback } from 'react';
import {
  useProposal,
  useBuy,
} from '@deriv/core';
import type {
  ActiveSymbol,
  Tick,
  ProposalInfo,
  ProposalParams,
  DurationLimits,
  BuyResult,
} from '@deriv/core';
import { useBaseTrading } from '@/hooks/use-base-trading';
import type { UseBaseTradingParams } from '@/hooks/use-base-trading';
import { computeDigitStats, getLastDigit } from '../lib/digit-stats';
import { clampRecoveryMultiplier } from '../lib/risk';
import type { StakeMode } from '../lib/risk';
import type { ContractMode, TradeType, DigitStats, OpenPosition, ClosedPosition } from '../lib/types';

const CONTRACT_TYPES = ['DIGITMATCH', 'DIGITDIFF', 'DIGITOVER', 'DIGITUNDER', 'DIGITEVEN', 'DIGITODD'];

interface UseDigitsTradingReturn {
  isConnected: boolean;
  isLoading: boolean;
  error: string | null;
  symbols: ActiveSymbol[];
  activeSymbol: ActiveSymbol | null;
  selectSymbol: (symbol: string) => void;
  currentTick: Tick | null;
  /** Recent tick price window for the active symbol (newest last). */
  prices: number[];
  lastDigit: number | null;
  digitStats: DigitStats;
  tradeType: TradeType;
  setTradeType: (type: TradeType) => void;
  contractMode: ContractMode;
  setContractMode: (mode: ContractMode) => void;
  selectedDigit: number;
  setSelectedDigit: (digit: number) => void;
  contractsAvailable: boolean;
  pipSize: number;
  stake: string;
  setStake: (value: string) => void;
  duration: number;
  setDuration: (value: number) => void;
  durationLimits: DurationLimits;
  defaultStake: number;
  proposal: ProposalInfo | null;
  isProposalLoading: boolean;
  buyContract: () => Promise<void>;
  isBuying: boolean;
  buyResult: BuyResult | null;
  buyError: string | null;
  clearBuyResult: () => void;
  openPositions: OpenPosition[];
  closedPositions: ClosedPosition[];
  sellContract: (contractId: number, bidPrice: string) => Promise<void>;
  sellingId: number | null;
  sellError: string | null;
  clearSellError: () => void;
  // Risk / strategy controls
  stakeMode: StakeMode;
  setStakeMode: (mode: StakeMode) => void;
  martingaleMultiplier: number;
  setMartingaleMultiplier: (value: number) => void;
  stakeBareMultiplier: number;
  setStakeBareMultiplier: (value: number) => void;
  takeProfit: string;
  setTakeProfit: (value: string) => void;
  stopLoss: string;
  setStopLoss: (value: string) => void;
  effectiveStake: number;
  sessionPnl: number;
  riskBlocked: boolean;
  resetSessionPnl: () => void;
}

export type UseDigitsTradingParams = Pick<UseBaseTradingParams, 'ws' | 'isConnected' | 'isExhausted' | 'isAuthenticated' | 'onAuthWSFailed'>;

export function useDigitsTrading({ ws, isConnected, isExhausted, isAuthenticated, onAuthWSFailed }: UseDigitsTradingParams): UseDigitsTradingReturn {
  const {
    ws: tradingWs,
    isConnected: tradingIsConnected,
    isLoading,
    error,
    symbols,
    activeSymbol,
    selectSymbol,
    currentTick,
    prices,
    pipSize,
    contractsAvailable,
    durationLimits,
    defaultStake,
    openPositions,
    closedPositions,
    sellContract,
    sellingId,
    sellError,
    clearSellError,
  } = useBaseTrading({ ws, isConnected, isExhausted, isAuthenticated, onAuthWSFailed, contractTypes: CONTRACT_TYPES });

  // Digits-specific trade state
  const [tradeType, setTradeTypeRaw] = useState<TradeType>('matches-differs');
  const [contractMode, setContractMode] = useState<ContractMode>('DIGITMATCH');
  const [selectedDigit, setSelectedDigit] = useState<number>(5);
  const [stake, setStake] = useState<string>('10');
  const [duration, setDuration] = useState<number>(5);

  // Strategy / risk state
  const [stakeMode, setStakeMode] = useState<StakeMode>('standard');
  const [martingaleMultiplier, setMartingaleMultiplierRaw] = useState<number>(2);
  const [stakeBareMultiplier, setStakeBareMultiplierRaw] = useState<number>(2);
  const [takeProfit, setTakeProfit] = useState<string>('');
  const [stopLoss, setStopLoss] = useState<string>('');
  // Realized P/L already banked when the session counter was last reset.
  const [sessionPnlBaseline, setSessionPnlBaseline] = useState<number>(0);

  const setMartingaleMultiplier = useCallback(
    (value: number) => setMartingaleMultiplierRaw(clampRecoveryMultiplier(value)),
    []
  );
  const setStakeBareMultiplier = useCallback(
    (value: number) => setStakeBareMultiplierRaw(clampRecoveryMultiplier(value)),
    []
  );

  // Reset contract mode to the first option of the selected trade type
  const setTradeType = useCallback((type: TradeType) => {
    setTradeTypeRaw(type);
    switch (type) {
      case 'matches-differs':
        setContractMode('DIGITMATCH');
        break;
      case 'over-under':
        setContractMode('DIGITOVER');
        break;
      case 'even-odd':
        setContractMode('DIGITEVEN');
        break;
    }
  }, []);

  const digitStats: DigitStats = useMemo(
    () => computeDigitStats(prices, pipSize),
    [prices, pipSize]
  );

  const lastDigit = useMemo(() => {
    if (currentTick) {
      return getLastDigit(currentTick.quote, pipSize);
    }
    if (prices.length > 0) {
      return getLastDigit(prices[prices.length - 1], pipSize);
    }
    return null;
  }, [currentTick, prices, pipSize]);

  // Realized P/L today from closed digit contracts (actual sell vs buy price).
  const realizedToday = useMemo(() => {
    if (!isAuthenticated) return 0;
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const startSec = Math.floor(startOfDay.getTime() / 1000);
    return closedPositions
      .filter(
        (p) =>
          p.sell_time >= startSec &&
          CONTRACT_TYPES.includes(p.contract_type)
      )
      .reduce((sum, p) => sum + (p.sell_price - p.buy_price), 0);
  }, [isAuthenticated, closedPositions]);

  const sessionPnl = realizedToday - sessionPnlBaseline;
  const resetSessionPnl = useCallback(() => {
    setSessionPnlBaseline(realizedToday);
  }, [realizedToday]);

  const effectiveStake = useMemo(() => {
    const base = parseFloat(stake) || 0;
    if (base <= 0) return 0;
    // Stake Bare applies only to Matches/Differs; every other trade type uses
    // the standard Martingale multiplier.
    const multiplier =
      tradeType === 'matches-differs' && stakeMode === 'stake-bare'
        ? stakeBareMultiplier
        : martingaleMultiplier;
    return Number((base * multiplier).toFixed(2));
  }, [stake, tradeType, stakeMode, stakeBareMultiplier, martingaleMultiplier]);

  const riskBlocked = useMemo(() => {
    const tp = parseFloat(takeProfit);
    const sl = parseFloat(stopLoss);
    if (Number.isFinite(tp) && tp > 0 && sessionPnl >= tp) return true;
    if (Number.isFinite(sl) && sl > 0 && sessionPnl <= -sl) return true;
    return false;
  }, [sessionPnl, takeProfit, stopLoss]);

  const {
    buyContract: buyWithProposal,
    isBuying,
    buyResult,
    buyError,
    clearBuyResult,
  } = useBuy(tradingWs, tradingIsConnected);

  // Null out params while a buy is in-flight — forces useProposal to unsubscribe
  // the consumed proposal ID. When isBuying flips back to false, the memo returns
  // real params and useProposal re-subscribes to get a fresh proposal.
  const proposalParams: ProposalParams | null = useMemo(() => {
    if (isBuying || !activeSymbol || riskBlocked) return null;
    if (!effectiveStake || effectiveStake <= 0) return null;

    const needsBarrier = contractMode !== 'DIGITEVEN' && contractMode !== 'DIGITODD';

    return {
      contractType: contractMode,
      symbol: activeSymbol.underlying_symbol,
      amount: effectiveStake,
      duration,
      durationUnit: 't',
      basis: 'stake' as const,
      currency: 'USD',
      ...(needsBarrier ? { barrier: selectedDigit } : {}),
    };
  }, [activeSymbol, contractMode, effectiveStake, stake, duration, selectedDigit, isBuying, riskBlocked]);

  const { proposal } = useProposal(tradingWs, tradingIsConnected, proposalParams);

  const buyContract = useCallback(async () => {
    if (riskBlocked) return;
    if (proposal) {
      await buyWithProposal(proposal);
    }
  }, [proposal, buyWithProposal, riskBlocked]);

  return {
    isConnected,
    isLoading,
    error,
    symbols,
    activeSymbol,
    selectSymbol,
    currentTick,
    prices,
    lastDigit,
    digitStats,
    tradeType,
    setTradeType,
    contractMode,
    setContractMode,
    selectedDigit,
    setSelectedDigit,
    contractsAvailable,
    pipSize,
    stake,
    setStake,
    duration,
    setDuration,
    durationLimits,
    defaultStake,
    proposal,
    isProposalLoading: isConnected && proposalParams !== null && proposal === null,
    buyContract,
    isBuying,
    buyResult,
    buyError,
    clearBuyResult,
    openPositions,
    closedPositions,
    sellContract,
    sellingId,
    sellError,
    clearSellError,
    stakeMode,
    setStakeMode,
    martingaleMultiplier,
    setMartingaleMultiplier,
    stakeBareMultiplier,
    setStakeBareMultiplier,
    takeProfit,
    setTakeProfit,
    stopLoss,
    setStopLoss,
    effectiveStake,
    sessionPnl,
    riskBlocked,
    resetSessionPnl,
  };
}
