export type PoolId = 'A' | 'B' | 'C';

export interface OvrTierConfig {
  id: string;
  offset: number; // 0 for x, 1 for x-1, ..., 10 for x-10
  pool: PoolId;
  ratePercent: number; // e.g. 0.15 for 0.15%
}

export interface SimulatorParams {
  maxOvr: number; // x, default 123
  pityB: number; // a, default 10
  pityA: number; // b, default 70
  budgetK: number; // K, default 70
  iterationsN: number; // N, default 50000
  tiers: OvrTierConfig[];
}

export interface NormalizedRates {
  pA: number; // 0..1
  pB: number; // 0..1
  pC: number; // 0..1
  totalPercent: number;
  poolTotalsPercent: Record<PoolId, number>;
  poolWeights: Record<PoolId, { offset: number; internalWeight: number; baseRate: number }[]>;
}

export interface MarkovOvrResult {
  ovr: number;
  offset: number;
  pool: PoolId;
  baseRate: number; // 0..1
  internalShare: number; // 0..1
  consolidatedRate: number; // 0..1
  expectedPulls: number | null;
}

export interface MarkovSolution {
  poolARate: number;
  poolBRate: number;
  poolCRate: number;
  poolABaseRate: number;
  poolBBaseRate: number;
  poolCBaseRate: number;
  expectedPullsA: number | null;
  expectedPullsB: number | null;
  expectedPullsC: number | null;
  ovrResults: MarkovOvrResult[];
  iterationsToConverge: number;
  maxResidual: number;
  stateCount: number;
}

export interface CumulativePoint {
  pull: number;
  probAtLeastOneA: number; // 0..1
  probAtLeastOneMaxOvr: number; // 0..1
}

export interface MonteCarloSummary {
  iterationsRun: number;
  budgetK: number;
  curveHorizon: number;
  probAtLeastOneAInK: number;
  probAtLeastOneMaxOvrInK: number;
  meanPoolAInK: number;
  meanPoolBInK: number;
  meanPoolCInK: number;
  luckPercentilesMaxOvr: {
    p10: number;
    p25: number;
    p50: number;
    p75: number;
    p90: number;
    observedRate: number;
  };
  cumulativeCurve: CumulativePoint[];
}

export interface FiniteBudgetExact {
  budgetK: number;
  probAtLeastOneAInK: number;
  probAtLeastOneMaxOvrInK: number;
  meanPoolAInK: number;
  meanPoolBInK: number | null;
  meanPoolCInK: number | null;
}

export type PityTriggerType =
  | 'NORMAL'
  | 'HARD_PITY_A'
  | 'PITY_B_GUARANTEE'
  | 'PITY_B_OVERRIDE_A';

export interface PullRecord {
  pullNumber: number;
  pityABefore: number;
  pityBBefore: number;
  pityAAfter: number;
  pityBAfter: number;
  pool: PoolId;
  ovr: number;
  ovrOffset: number;
  trigger: PityTriggerType;
}
