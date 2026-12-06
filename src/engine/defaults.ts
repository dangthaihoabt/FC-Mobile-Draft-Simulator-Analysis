import type { NormalizedRates, OvrTierConfig, PoolId, SimulatorParams } from './types';

export const DEFAULT_TIERS: OvrTierConfig[] = [
  // Pool A (Total Base = 1.50%)
  { id: 'ovr-0', offset: 0, pool: 'A', ratePercent: 0.15 },
  { id: 'ovr-1', offset: 1, pool: 'A', ratePercent: 0.60 },
  { id: 'ovr-2', offset: 2, pool: 'A', ratePercent: 0.75 },
  // Pool B (Total Base = 18.00%)
  { id: 'ovr-3', offset: 3, pool: 'B', ratePercent: 4.00 },
  { id: 'ovr-4', offset: 4, pool: 'B', ratePercent: 6.00 },
  { id: 'ovr-5', offset: 5, pool: 'B', ratePercent: 8.00 },
  // Pool C (Total Base = 80.50%)
  { id: 'ovr-6', offset: 6, pool: 'C', ratePercent: 16.10 },
  { id: 'ovr-7', offset: 7, pool: 'C', ratePercent: 16.10 },
  { id: 'ovr-8', offset: 8, pool: 'C', ratePercent: 16.10 },
  { id: 'ovr-9', offset: 9, pool: 'C', ratePercent: 16.10 },
  { id: 'ovr-10', offset: 10, pool: 'C', ratePercent: 16.10 },
];

export function createDefaultParams(): SimulatorParams {
  return {
    maxOvr: 123,
    pityB: 10,
    pityA: 70,
    budgetK: 70,
    iterationsN: 50000,
    tiers: DEFAULT_TIERS.map((t) => ({ ...t })),
  };
}

export function normalizeRates(tiers: OvrTierConfig[]): NormalizedRates {
  const poolTotalsPercent: Record<PoolId, number> = { A: 0, B: 0, C: 0 };

  for (const tier of tiers) {
    const safeRate = Number.isFinite(tier.ratePercent) && tier.ratePercent > 0 ? tier.ratePercent : 0;
    poolTotalsPercent[tier.pool] += safeRate;
  }

  const totalPercent = poolTotalsPercent.A + poolTotalsPercent.B + poolTotalsPercent.C;
  const divisor = totalPercent > 0 ? totalPercent : 100;

  const pA = poolTotalsPercent.A / divisor;
  const pB = poolTotalsPercent.B / divisor;
  const pC = poolTotalsPercent.C / divisor;

  const poolWeights: NormalizedRates['poolWeights'] = {
    A: [],
    B: [],
    C: [],
  };

  for (const pool of ['A', 'B', 'C'] as const) {
    const poolTiers = tiers.filter((t) => t.pool === pool);
    const poolSum = poolTotalsPercent[pool];
    const fallbackWeight = poolTiers.length > 0 ? 1 / poolTiers.length : 0;

    for (const t of poolTiers) {
      const safeRate = Number.isFinite(t.ratePercent) && t.ratePercent > 0 ? t.ratePercent : 0;
      const internalWeight = poolSum > 0 ? safeRate / poolSum : fallbackWeight;
      poolWeights[pool].push({
        offset: t.offset,
        internalWeight,
        baseRate: safeRate / divisor,
      });
    }
  }

  return {
    pA,
    pB,
    pC,
    totalPercent,
    poolTotalsPercent,
    poolWeights,
  };
}

export function scaleTiersTo100(tiers: OvrTierConfig[]): OvrTierConfig[] {
  const total = tiers.reduce((acc, t) => acc + Math.max(0, t.ratePercent || 0), 0);
  if (total <= 0) {
    return DEFAULT_TIERS.map((t) => ({ ...t }));
  }

  const scaled = tiers.map((t) => ({
    ...t,
    ratePercent: Number(((Math.max(0, t.ratePercent || 0) / total) * 100).toFixed(4)),
  }));

  // Fix rounding drift on the last non-zero tier so sum is exact to 4 decimals
  const currentSum = scaled.reduce((acc, t) => acc + t.ratePercent, 0);
  const diff = Number((100 - currentSum).toFixed(4));
  for (let i = scaled.length - 1; i >= 0; i--) {
    if (scaled[i].ratePercent + diff >= 0) {
      scaled[i].ratePercent = Number((scaled[i].ratePercent + diff).toFixed(4));
      break;
    }
  }

  return scaled;
}
