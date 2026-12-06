import { normalizeRates } from './defaults';
import type {
  CumulativePoint,
  FiniteBudgetExact,
  MarkovOvrResult,
  MarkovSolution,
  MonteCarloSummary,
  NormalizedRates,
  PityTriggerType,
  PoolId,
  PullRecord,
  SimulatorParams,
} from './types';

export interface SinglePullState {
  pityA: number;
  pityB: number;
}

export interface SinglePullOutcome {
  nextState: SinglePullState;
  pool: PoolId;
  ovrOffset: number;
  ovr: number;
  trigger: PityTriggerType;
}

/**
 * Exact Single-Pull State Machine:
 * 1. Increment counters first: pity_A += 1, pity_B += 1
 * 2. Determine winning Pool (u in [0, 1)):
 *    - Case 1 (pity_A >= b): Strictly Pool A (100% priority over Pool B, even if pity_B >= a)
 *    - Case 2 (pity_B >= a && pity_A < b): Pool A keeps base rate pA, Pool C suppressed into Pool B (1 - pA)
 *    - Case 3 (pity_A < b && pity_B < a): Normal pull (pA, pB, pC)
 * 3. Update Pity Counters post-pull:
 *    - Pool A: Reset BOTH pity_A = 0 and pity_B = 0
 *    - Pool B: Reset pity_B = 0 ONLY (pity_A unchanged)
 *    - Pool C: Keep both unchanged
 * 4. Determine specific OVR inside winning Pool using sub_u in [0, 1).
 */
export function stepSinglePull(
  state: SinglePullState,
  pityLimitA: number,
  pityLimitB: number,
  maxOvr: number,
  rates: NormalizedRates,
  u: number,
  subU: number
): SinglePullOutcome {
  // Step 1: Increment counters first
  const currentA = state.pityA + 1;
  const currentB = state.pityB + 1;

  // Step 2: Determine winning Pool & trigger tag
  let pool: PoolId;
  let trigger: PityTriggerType;

  if (currentA >= pityLimitA) {
    // Case 1: Hard Pity A overrides everything (including simultaneous Pity B)
    pool = 'A';
    trigger = 'HARD_PITY_A';
  } else if (currentB >= pityLimitB) {
    // Case 2: Hard Pity B — Pool A retains exact base rate, Pool C is suppressed into Pool B
    if (u < rates.pA) {
      pool = 'A';
      trigger = 'PITY_B_OVERRIDE_A';
    } else {
      pool = 'B';
      trigger = 'PITY_B_GUARANTEE';
    }
  } else {
    // Case 3: Normal Pull
    trigger = 'NORMAL';
    if (u < rates.pA) {
      pool = 'A';
    } else if (u < rates.pA + rates.pB) {
      pool = 'B';
    } else {
      pool = 'C';
    }
  }

  // Step 3: Post-pull counter reset rules
  let nextA = currentA;
  let nextB = currentB;

  if (pool === 'A') {
    nextA = 0;
    nextB = 0;
  } else if (pool === 'B') {
    nextB = 0;
  }

  // Step 4: Determine specific OVR inside winning Pool
  const candidates = rates.poolWeights[pool];
  let chosenOffset = candidates.length > 0 ? candidates[candidates.length - 1].offset : 0;
  let cumulative = 0;

  for (let i = 0; i < candidates.length; i++) {
    cumulative += candidates[i].internalWeight;
    if (subU < cumulative || i === candidates.length - 1) {
      chosenOffset = candidates[i].offset;
      break;
    }
  }

  return {
    nextState: { pityA: nextA, pityB: nextB },
    pool,
    ovrOffset: chosenOffset,
    ovr: maxOvr - chosenOffset,
    trigger,
  };
}

/**
 * Exact Stationary Distribution Solver (Markov Renewal-Reward Engine)
 *
 * Computes the exact stationary distribution of the (pity_A, pity_B) state space
 * of size b * a using a single forward pass over a Pool A renewal cycle.
 * Since every Pool A hit resets both (pity_A, pity_B) -> (0, 0), the expected
 * visits per cycle satisfy an exact forward recurrence requiring only O(min(a, b)) memory
 * and supporting arbitrarily large pity limits a, b without memory overflow.
 */
export function solveMarkovExact(params: SimulatorParams): MarkovSolution {
  const a = Math.max(1, Math.round(params.pityB || 1));
  const b = Math.max(1, Math.round(params.pityA || 1));
  const rates = normalizeRates(params.tiers);
  const { pA, pB, pC } = rates;

  const stateCount = b * a;
  const effA = Math.min(a, b);
  let v = new Float64Array(effA);
  let vNext = new Float64Array(effA);
  v[0] = 1.0;

  let totalCycleMass = 0;
  let totalB = 0;
  let totalC = 0;
  let stepsExecuted = 0;

  for (let i = 0; i < b; i++) {
    stepsExecuted = i + 1;
    let rowSum = 0;
    for (let j = 0; j < effA; j++) {
      rowSum += v[j];
    }

    if (rowSum === 0 || (pA > 0 && rowSum < 1e-16)) {
      break;
    }

    totalCycleMass += rowSum;

    // On the final step (i + 1 === b), Hard Pity A guarantees Pool A (100%)
    if (i + 1 >= b) {
      break;
    }

    vNext.fill(0);
    let bHits = 0;

    // States with j < a - 1 follow Normal Pull transitions (or all states if a > b)
    const normalLimit = a <= b ? a - 1 : effA;
    for (let j = 0; j < normalLimit; j++) {
      const m = v[j];
      if (m === 0) continue;
      bHits += m * pB;
      const cHit = m * pC;
      totalC += cHit;
      if (j + 1 < effA) {
        vNext[j + 1] = cHit;
      }
    }

    // State j === a - 1 (when reachable before b) triggers Hard Pity B
    if (a <= b) {
      const lastM = v[a - 1];
      if (lastM > 0) {
        bHits += lastM * (1 - pA);
      }
    }

    totalB += bHits;
    vNext[0] = bHits;

    const tmp = v;
    v = vNext;
    vNext = tmp;
  }

  const safeCycleMass = totalCycleMass > 0 ? totalCycleMass : 1;
  const poolARate = 1 / safeCycleMass;
  const poolBRate = totalB / safeCycleMass;
  const poolCRate = totalC / safeCycleMass;

  const poolRates: Record<PoolId, number> = {
    A: poolARate,
    B: poolBRate,
    C: poolCRate,
  };

  const ovrResults: MarkovOvrResult[] = [];
  for (const pool of ['A', 'B', 'C'] as const) {
    const weights = rates.poolWeights[pool];
    const effectivePoolRate = poolRates[pool];

    for (const w of weights) {
      const consolidatedRate = effectivePoolRate * w.internalWeight;
      ovrResults.push({
        ovr: params.maxOvr - w.offset,
        offset: w.offset,
        pool,
        baseRate: w.baseRate,
        internalShare: w.internalWeight,
        consolidatedRate,
        expectedPulls: consolidatedRate > 0 ? 1 / consolidatedRate : null,
      });
    }
  }

  return {
    poolARate,
    poolBRate,
    poolCRate,
    poolABaseRate: pA,
    poolBBaseRate: pB,
    poolCBaseRate: pC,
    expectedPullsA: poolARate > 0 ? 1 / poolARate : null,
    expectedPullsB: poolBRate > 0 ? 1 / poolBRate : null,
    expectedPullsC: poolCRate > 0 ? 1 / poolCRate : null,
    ovrResults,
    iterationsToConverge: stepsExecuted,
    maxResidual: 0,
    stateCount,
  };
}

/**
 * Exact Finite-Horizon Solver for Budget K (starting from pity_A = 0, pity_B = 0).
 * Computes exact probabilities of hitting >= 1 Pool A or Max OVR within K draws,
 * as well as exact expected Pool A / B / C card counts within K draws.
 */
export function solveFiniteBudgetExact(params: SimulatorParams): FiniteBudgetExact {
  const k = Math.max(1, Math.round(params.budgetK || 1));
  const a = Math.max(1, Math.round(params.pityB || 1));
  const b = Math.max(1, Math.round(params.pityA || 1));
  const rates = normalizeRates(params.tiers);
  const { pA, pB, pC } = rates;

  const maxOvrWeightEntry = rates.poolWeights.A.find((w) => w.offset === 0);
  const q = maxOvrWeightEntry ? maxOvrWeightEntry.internalWeight : 0;

  // 1. Exact P(>= 1 Pool A in K draws):
  // Pool B pity never changes Pool A's per-pull rate pA.
  const probAtLeastOneAInK = k >= b ? 1.0 : 1 - Math.pow(1 - pA, k);

  // 2. Exact P(>= 1 Max OVR in K draws):
  let probAtLeastOneMaxOvrInK = 0;
  if (q > 0) {
    if (k < b) {
      probAtLeastOneMaxOvrInK = 1 - Math.pow(1 - pA * q, k);
    } else if (b === 1 || pA >= 1) {
      probAtLeastOneMaxOvrInK = 1 - Math.pow(1 - q, k);
    } else if (k <= 250000) {
      const ring = new Float64Array(b);
      let zeroIdx = 0;
      ring[0] = 1;
      let mult = 1;
      let totalSum = 1;
      const failA = 1 - pA;

      for (let step = 0; step < k; step++) {
        const nextZeroSlot = (zeroIdx + 1) % b;
        const hardPityMass = ring[nextZeroSlot] * mult;
        const otherMass = Math.max(0, totalSum - hardPityMass);
        const hitAMass = hardPityMass + pA * otherMass;
        const survivingToZero = hitAMass * (1 - q);
        const survivingOther = otherMass * failA;

        totalSum = survivingOther + survivingToZero;
        mult *= failA;
        zeroIdx = nextZeroSlot;
        ring[zeroIdx] = survivingToZero / mult;

        if (totalSum < 1e-15) {
          totalSum = 0;
          break;
        }
        if (mult < 1e-100) {
          let recomputed = 0;
          for (let r = 0; r < b; r++) {
            ring[r] *= mult;
            recomputed += ring[r];
          }
          mult = 1;
          totalSum = recomputed;
        }
      }
      probAtLeastOneMaxOvrInK = Math.max(0, Math.min(1, 1 - totalSum));
    } else {
      const markov = solveMarkovExact(params);
      const maxOvrRate = markov.ovrResults.find((r) => r.offset === 0)?.consolidatedRate ?? 0;
      probAtLeastOneMaxOvrInK = 1 - Math.pow(1 - maxOvrRate, k);
    }
  }

  // 3. Exact Expected Pool A in K draws:
  let meanPoolAInK: number;
  if (k < b) {
    meanPoolAInK = k * pA;
  } else if (b === 1 || pA >= 1) {
    meanPoolAInK = k;
  } else if (k <= 250000) {
    const ringA = new Float64Array(b);
    let zeroIdx = 0;
    ringA[0] = 1;
    let mult = 1;
    let expectedA = 0;
    const failA = 1 - pA;

    for (let step = 0; step < k; step++) {
      const nextZero = (zeroIdx + 1) % b;
      const hardPityMass = ringA[nextZero] * mult;
      const otherMass = Math.max(0, 1 - hardPityMass);
      const hitAMass = hardPityMass + pA * otherMass;
      expectedA += hitAMass;

      mult *= failA;
      zeroIdx = nextZero;
      ringA[zeroIdx] = hitAMass / mult;

      if (mult < 1e-100) {
        for (let r = 0; r < b; r++) {
          ringA[r] *= mult;
        }
        mult = 1;
      }
    }
    meanPoolAInK = expectedA;
  } else {
    meanPoolAInK = k * solveMarkovExact(params).poolARate;
  }

  // 4. Exact Expected Pool B & C in K draws:
  let meanPoolBInK: number | null = null;
  let meanPoolCInK: number | null = null;

  if (k < a && k < b) {
    meanPoolBInK = k * pB;
    meanPoolCInK = k * pC;
  } else if (k < b) {
    if (a === 1) {
      meanPoolBInK = k * (1 - pA);
      meanPoolCInK = 0;
    } else if (pC <= 0) {
      meanPoolBInK = k * pB;
      meanPoolCInK = 0;
    } else if (k <= 250000) {
      const ringB = new Float64Array(a);
      let zeroIdx = 0;
      ringB[0] = 1;
      let mult = 1;
      let expectedB = 0;
      let expectedC = 0;

      for (let step = 0; step < k; step++) {
        const nextZero = (zeroIdx + 1) % a;
        const pityBMass = ringB[nextZero] * mult;
        const otherMass = Math.max(0, 1 - pityBMass);
        const bHit = otherMass * pB + pityBMass * (1 - pA);
        const cHit = otherMass * pC;

        expectedB += bHit;
        expectedC += cHit;

        mult *= pC;
        zeroIdx = nextZero;
        ringB[zeroIdx] = (pA + bHit) / mult;

        if (mult < 1e-100) {
          for (let r = 0; r < a; r++) {
            ringB[r] *= mult;
          }
          mult = 1;
        }
      }
      meanPoolBInK = expectedB;
      meanPoolCInK = expectedC;
    }
  } else if (k * b * a <= 2500000) {
    let dp = new Float64Array(b * a);
    let dpNext = new Float64Array(b * a);
    dp[0] = 1;
    let expectedB = 0;
    let expectedC = 0;

    for (let step = 0; step < k; step++) {
      dpNext.fill(0);
      const maxI = Math.min(b - 1, step);
      let resetToZeroZero = 0;

      for (let i = 0; i <= maxI; i++) {
        const maxJ = Math.min(a - 1, i);
        const rowOffset = i * a;

        if (i + 1 === b) {
          for (let j = 0; j <= maxJ; j++) {
            resetToZeroZero += dp[rowOffset + j];
          }
        } else {
          const nextRowOffset = (i + 1) * a;
          let rowBHit = 0;

          for (let j = 0; j <= maxJ; j++) {
            const m = dp[rowOffset + j];
            if (m === 0) continue;
            resetToZeroZero += m * pA;
            if (j + 1 >= a) {
              rowBHit += m * (1 - pA);
            } else {
              rowBHit += m * pB;
              const cHit = m * pC;
              expectedC += cHit;
              dpNext[nextRowOffset + j + 1] += cHit;
            }
          }

          expectedB += rowBHit;
          dpNext[nextRowOffset] += rowBHit;
        }
      }

      dpNext[0] += resetToZeroZero;
      const tmp = dp;
      dp = dpNext;
      dpNext = tmp;
    }

    meanPoolBInK = expectedB;
    meanPoolCInK = expectedC;
  }

  return {
    budgetK: k,
    probAtLeastOneAInK,
    probAtLeastOneMaxOvrInK,
    meanPoolAInK,
    meanPoolBInK,
    meanPoolCInK,
  };
}

export interface MonteCarloAccumulator {
  iterationsDone: number;
  budgetK: number;
  curveHorizon: number;
  countHitAInK: number;
  countHitMaxOvrInK: number;
  totalAInK: number;
  totalBInK: number;
  totalCInK: number;
  firstHitACountsByPull: Uint32Array; // length curveHorizon + 1 (1-indexed)
  firstHitMaxOvrCountsByPull: Uint32Array; // length curveHorizon + 1 (1-indexed)
  firstMaxOvrPulls: number[]; // pull number (1..Infinity) when 1st Max OVR hits
}

export function createMonteCarloAccumulator(budgetK: number): MonteCarloAccumulator {
  const safeK = Math.max(1, Math.round(budgetK || 1));
  const curveHorizon = Math.max(safeK, 700);
  return {
    iterationsDone: 0,
    budgetK: safeK,
    curveHorizon,
    countHitAInK: 0,
    countHitMaxOvrInK: 0,
    totalAInK: 0,
    totalBInK: 0,
    totalCInK: 0,
    firstHitACountsByPull: new Uint32Array(curveHorizon + 1),
    firstHitMaxOvrCountsByPull: new Uint32Array(curveHorizon + 1),
    firstMaxOvrPulls: [],
  };
}

/**
 * Fast Xorshift32 PRNG option or Math.random() for deterministic testing & high throughput.
 */
export function runMonteCarloChunk(
  acc: MonteCarloAccumulator,
  params: SimulatorParams,
  batchSize: number,
  rng: () => number = Math.random
): void {
  const a = Math.max(1, Math.round(params.pityB));
  const b = Math.max(1, Math.round(params.pityA));
  const rates = normalizeRates(params.tiers);
  const { pA, pB } = rates;

  // Max OVR (offset 0) internal probability inside Pool A
  const maxOvrWeightEntry = rates.poolWeights.A.find((w) => w.offset === 0);
  const maxOvrInternalProb = maxOvrWeightEntry ? maxOvrWeightEntry.internalWeight : 0;

  const k = acc.budgetK;
  const horizon = acc.curveHorizon;
  // Cap tail search for 1st Max OVR so percentiles remain accurate without infinite loops when maxOvrInternalProb == 0
  const maxPercentileSearch = maxOvrInternalProb > 0 ? Math.max(horizon, b * 60, 4000) : horizon;

  for (let n = 0; n < batchSize; n++) {
    let pityA = 0;
    let pityB = 0;
    let firstAPull = 0;
    let firstMaxOvrPull = 0;
    let countAInK = 0;
    let countBInK = 0;
    let countCInK = 0;

    let pull = 1;
    while (pull <= horizon || (maxOvrInternalProb > 0 && firstMaxOvrPull === 0 && pull <= maxPercentileSearch)) {
      pityA += 1;
      pityB += 1;

      const u = rng();
      let pool: PoolId;

      if (pityA >= b) {
        pool = 'A';
      } else if (pityB >= a) {
        pool = u < pA ? 'A' : 'B';
      } else {
        if (u < pA) {
          pool = 'A';
        } else if (u < pA + pB) {
          pool = 'B';
        } else {
          pool = 'C';
        }
      }

      if (pool === 'A') {
        pityA = 0;
        pityB = 0;
        if (firstAPull === 0) {
          firstAPull = pull;
        }
        if (pull <= k) {
          countAInK += 1;
        }
        if (firstMaxOvrPull === 0 && maxOvrInternalProb > 0) {
          if (rng() < maxOvrInternalProb) {
            firstMaxOvrPull = pull;
          }
        }
      } else if (pool === 'B') {
        pityB = 0;
        if (pull <= k) {
          countBInK += 1;
        }
      } else {
        if (pull <= k) {
          countCInK += 1;
        }
      }

      pull += 1;
    }

    acc.iterationsDone += 1;
    acc.totalAInK += countAInK;
    acc.totalBInK += countBInK;
    acc.totalCInK += countCInK;

    if (firstAPull > 0 && firstAPull <= k) {
      acc.countHitAInK += 1;
    }
    if (firstMaxOvrPull > 0 && firstMaxOvrPull <= k) {
      acc.countHitMaxOvrInK += 1;
    }
    if (firstAPull > 0 && firstAPull <= horizon) {
      acc.firstHitACountsByPull[firstAPull] += 1;
    }
    if (firstMaxOvrPull > 0 && firstMaxOvrPull <= horizon) {
      acc.firstHitMaxOvrCountsByPull[firstMaxOvrPull] += 1;
    }
    if (firstMaxOvrPull > 0) {
      acc.firstMaxOvrPulls.push(firstMaxOvrPull);
    }
  }
}

export function finalizeMonteCarloSummary(acc: MonteCarloAccumulator): MonteCarloSummary {
  const n = Math.max(1, acc.iterationsDone);
  const cumulativeCurve: CumulativePoint[] = [];

  // Downsample curve points only when horizon > 1000 so large K values render smoothly
  const step = acc.curveHorizon > 1000 ? Math.ceil(acc.curveHorizon / 800) : 1;
  let cumA = 0;
  let cumMaxOvr = 0;

  for (let p = 1; p <= acc.curveHorizon; p++) {
    cumA += acc.firstHitACountsByPull[p];
    cumMaxOvr += acc.firstHitMaxOvrCountsByPull[p];
    if (p === 1 || p === acc.budgetK || p === acc.curveHorizon || p % step === 0) {
      cumulativeCurve.push({
        pull: p,
        probAtLeastOneA: cumA / n,
        probAtLeastOneMaxOvr: cumMaxOvr / n,
      });
    }
  }

  const sortedPulls = acc.firstMaxOvrPulls.slice().sort((x, y) => x - y);
  const percentile = (q: number): number => {
    if (sortedPulls.length === 0) return 0;
    const idx = Math.min(sortedPulls.length - 1, Math.max(0, Math.floor(q * (sortedPulls.length - 1))));
    return sortedPulls[idx];
  };

  return {
    iterationsRun: acc.iterationsDone,
    budgetK: acc.budgetK,
    curveHorizon: acc.curveHorizon,
    probAtLeastOneAInK: acc.countHitAInK / n,
    probAtLeastOneMaxOvrInK: acc.countHitMaxOvrInK / n,
    meanPoolAInK: acc.totalAInK / n,
    meanPoolBInK: acc.totalBInK / n,
    meanPoolCInK: acc.totalCInK / n,
    luckPercentilesMaxOvr: {
      p10: percentile(0.10),
      p25: percentile(0.25),
      p50: percentile(0.50),
      p75: percentile(0.75),
      p90: percentile(0.90),
      observedRate: sortedPulls.length / n,
    },
    cumulativeCurve,
  };
}

export function executeLivePulls(
  count: number,
  currentPityA: number,
  currentPityB: number,
  startingPullNumber: number,
  params: SimulatorParams,
  rng: () => number = Math.random
): {
  records: PullRecord[];
  nextPityA: number;
  nextPityB: number;
} {
  const rates = normalizeRates(params.tiers);
  let state: SinglePullState = { pityA: currentPityA, pityB: currentPityB };
  const records: PullRecord[] = [];

  for (let i = 0; i < count; i++) {
    const beforeA = state.pityA;
    const beforeB = state.pityB;
    const outcome = stepSinglePull(
      state,
      params.pityA,
      params.pityB,
      params.maxOvr,
      rates,
      rng(),
      rng()
    );
    records.push({
      pullNumber: startingPullNumber + i + 1,
      pityABefore: beforeA,
      pityBBefore: beforeB,
      pityAAfter: outcome.nextState.pityA,
      pityBAfter: outcome.nextState.pityB,
      pool: outcome.pool,
      ovr: outcome.ovr,
      ovrOffset: outcome.ovrOffset,
      trigger: outcome.trigger,
    });
    state = outcome.nextState;
  }

  return {
    records,
    nextPityA: state.pityA,
    nextPityB: state.pityB,
  };
}
