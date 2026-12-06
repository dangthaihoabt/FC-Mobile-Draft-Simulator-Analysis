import test from 'node:test';
import assert from 'node:assert/strict';
import { createDefaultParams, normalizeRates, scaleTiersTo100 } from './defaults';
import {
  createMonteCarloAccumulator,
  executeLivePulls,
  finalizeMonteCarloSummary,
  runMonteCarloChunk,
  solveFiniteBudgetExact,
  solveMarkovExact,
  stepSinglePull,
} from './gachaMath';

function createSeededRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}

test('Default parameters sum to 100.00% across all OVR tiers', () => {
  const params = createDefaultParams();
  const rates = normalizeRates(params.tiers);
  assert.ok(Math.abs(rates.totalPercent - 100) < 1e-9);
  assert.ok(Math.abs(rates.pA - 0.015) < 1e-12);
  assert.ok(Math.abs(rates.pB - 0.18) < 1e-12);
  assert.ok(Math.abs(rates.pC - 0.805) < 1e-12);
});

test('Markov exact solver reproduces exact benchmark: Pool A = 2.30%, Pool B ~ 20.22% (~20.2%)', () => {
  const params = createDefaultParams();
  const solution = solveMarkovExact(params);

  // Exact analytical values: Pool A = 0.0229767 (2.30%), Pool B = 0.2021833 (20.22%, ~20.2%)
  assert.equal(solution.stateCount, 700);
  assert.ok(solution.maxResidual < 1e-12);
  assert.equal((solution.poolARate * 100).toFixed(2), '2.30');
  assert.ok(Math.abs(solution.poolBRate - 0.2021833) < 1e-5);
  assert.ok(Math.abs(solution.poolARate + solution.poolBRate + solution.poolCRate - 1) < 1e-12);

  const maxOvrResult = solution.ovrResults.find((r) => r.offset === 0);
  assert.ok(maxOvrResult);
  assert.equal((maxOvrResult.consolidatedRate * 100).toFixed(2), '0.23');
  assert.ok(maxOvrResult.expectedPulls !== null && Math.abs(maxOvrResult.expectedPulls - 435.22) < 0.2);
});

test('Case 1: Hard Pity A strictly overrides Hard Pity B at simultaneous collision (pity_A == 70, pity_B == 10)', () => {
  const params = createDefaultParams();
  const rates = normalizeRates(params.tiers);

  // Before pull: pityA = 69, pityB = 9 -> after increment: 70 and 10
  const outcome = stepSinglePull({ pityA: 69, pityB: 9 }, 70, 10, 123, rates, 0.9999, 0.05);
  assert.equal(outcome.pool, 'A');
  assert.equal(outcome.trigger, 'HARD_PITY_A');
  assert.equal(outcome.nextState.pityA, 0);
  assert.equal(outcome.nextState.pityB, 0);
  assert.equal(outcome.ovr, 123);
});

test('Case 2: Hard Pity B keeps Pool A base probability (1.50%), suppresses Pool C, and natural Pool A resets BOTH counters', () => {
  const params = createDefaultParams();
  const rates = normalizeRates(params.tiers);

  // Before pull: pityA = 9, pityB = 9 -> after increment: 10 < 70, 10 >= 10
  // u = 0.014 < 0.015 -> natural Pool A override resets both pityA and pityB to 0
  const poolAHit = stepSinglePull({ pityA: 9, pityB: 9 }, 70, 10, 123, rates, 0.014, 0.5);
  assert.equal(poolAHit.pool, 'A');
  assert.equal(poolAHit.trigger, 'PITY_B_OVERRIDE_A');
  assert.equal(poolAHit.nextState.pityA, 0);
  assert.equal(poolAHit.nextState.pityB, 0);

  // u = 0.99 >= 0.015 -> Pool C suppressed into Pool B; resets pityB ONLY, pityA stays at 10
  const poolBHit = stepSinglePull({ pityA: 9, pityB: 9 }, 70, 10, 123, rates, 0.99, 0.5);
  assert.equal(poolBHit.pool, 'B');
  assert.equal(poolBHit.trigger, 'PITY_B_GUARANTEE');
  assert.equal(poolBHit.nextState.pityA, 10);
  assert.equal(poolBHit.nextState.pityB, 0);
});

test('Case 3: Normal pull keeps counters on Pool C and resets only pityB on Pool B', () => {
  const params = createDefaultParams();
  const rates = normalizeRates(params.tiers);

  const poolCHit = stepSinglePull({ pityA: 3, pityB: 4 }, 70, 10, 123, rates, 0.5, 0.1);
  assert.equal(poolCHit.pool, 'C');
  assert.equal(poolCHit.trigger, 'NORMAL');
  assert.equal(poolCHit.nextState.pityA, 4);
  assert.equal(poolCHit.nextState.pityB, 5);

  const poolBHit = stepSinglePull({ pityA: 3, pityB: 4 }, 70, 10, 123, rates, 0.1, 0.1);
  assert.equal(poolBHit.pool, 'B');
  assert.equal(poolBHit.nextState.pityA, 4);
  assert.equal(poolBHit.nextState.pityB, 0);
});

test('Monte Carlo engine matches finite K=70 renewal yield and shows exact 100% Pool A guarantee at K=70', () => {
  const params = createDefaultParams();
  const acc = createMonteCarloAccumulator(70);
  const rng = createSeededRng(42);
  runMonteCarloChunk(acc, params, 10000, rng);
  const summary = finalizeMonteCarloSummary(acc);

  // At pull 70, probability of >= 1 Pool A MUST be 100% (1.0)
  assert.equal(summary.probAtLeastOneAInK, 1.0);
  assert.equal(summary.cumulativeCurve[69].pull, 70);
  assert.equal(summary.cumulativeCurve[69].probAtLeastOneA, 1.0);

  // Starting from (0,0), expected Pool A in the first 70 pulls is ~1.403
  assert.ok(Math.abs(summary.meanPoolAInK - 1.403) < 0.05);
  // Mean Pool B in first 70 pulls is ~14.13
  assert.ok(Math.abs(summary.meanPoolBInK - 14.13) < 0.25);

  const lp = summary.luckPercentilesMaxOvr;
  assert.ok(lp.p10 > 0 && lp.p10 <= lp.p25 && lp.p25 <= lp.p50 && lp.p50 <= lp.p75 && lp.p75 <= lp.p90);
});

test('Live pull executor guarantees at least one Pool B or A within 10 pulls', () => {
  const params = createDefaultParams();
  const rng = createSeededRng(999);
  const { records } = executeLivePulls(10, 0, 0, 0, params, rng);
  assert.equal(records.length, 10);
  const hasAorB = records.some((r) => r.pool === 'A' || r.pool === 'B');
  assert.equal(hasAorB, true);
});

test('scaleTiersTo100 normalizes arbitrary tier rates cleanly back to 100%', () => {
  const params = createDefaultParams();
  params.tiers[0].ratePercent = 10;
  const scaled = scaleTiersTo100(params.tiers);
  const sum = scaled.reduce((acc, t) => acc + t.ratePercent, 0);
  assert.ok(Math.abs(sum - 100) < 1e-4);
});

test('Markov and Monte Carlo handle large unbounded parameters (x=200, a=50, b=1000, K=1500)', () => {
  const params = createDefaultParams();
  params.maxOvr = 200;
  params.pityB = 50;
  params.pityA = 1000;
  params.budgetK = 1500;

  const markov = solveMarkovExact(params);
  assert.equal(markov.stateCount, 50000);
  assert.ok(markov.poolARate > 0.015 && markov.poolARate < 0.016);
  assert.equal(markov.ovrResults[0].ovr, 200);

  const acc = createMonteCarloAccumulator(params.budgetK);
  const rng = createSeededRng(123);
  runMonteCarloChunk(acc, params, 500, rng);
  const summary = finalizeMonteCarloSummary(acc);
  assert.equal(summary.budgetK, 1500);
  assert.equal(summary.probAtLeastOneAInK, 1.0);
  assert.ok(summary.cumulativeCurve.some((pt) => pt.pull === 1500));
});

test('solveFiniteBudgetExact returns exact base rates with zero pity effect when K < a and K < b (e.g. K=1, b=70)', () => {
  const params = createDefaultParams();
  params.budgetK = 1;
  const exact1 = solveFiniteBudgetExact(params);
  assert.ok(Math.abs(exact1.probAtLeastOneAInK - 0.015) < 1e-12);
  assert.ok(Math.abs(exact1.probAtLeastOneMaxOvrInK - 0.0015) < 1e-12);
  assert.ok(Math.abs(exact1.meanPoolAInK - 0.015) < 1e-12);
  assert.ok(exact1.meanPoolBInK !== null && Math.abs(exact1.meanPoolBInK - 0.18) < 1e-12);
  assert.ok(exact1.meanPoolCInK !== null && Math.abs(exact1.meanPoolCInK - 0.805) < 1e-12);

  params.budgetK = 5;
  const exact5 = solveFiniteBudgetExact(params);
  assert.ok(Math.abs(exact5.probAtLeastOneAInK - (1 - Math.pow(1 - 0.015, 5))) < 1e-12);
  assert.ok(Math.abs(exact5.probAtLeastOneMaxOvrInK - (1 - Math.pow(1 - 0.0015, 5))) < 1e-12);
  assert.ok(exact5.meanPoolBInK !== null && Math.abs(exact5.meanPoolBInK - 5 * 0.18) < 1e-12);
});

test('solveFiniteBudgetExact isolates Pity B boost when a <= K < b and matches 2D DP / Monte Carlo for K >= b', () => {
  const params = createDefaultParams();
  params.budgetK = 30;
  const exact30 = solveFiniteBudgetExact(params);
  // Pool A & Max OVR remain unaffected by Pity B when K < b
  assert.ok(Math.abs(exact30.probAtLeastOneAInK - (1 - Math.pow(1 - 0.015, 30))) < 1e-12);
  assert.ok(Math.abs(exact30.probAtLeastOneMaxOvrInK - (1 - Math.pow(1 - 0.0015, 30))) < 1e-12);
  assert.ok(Math.abs(exact30.meanPoolAInK - 30 * 0.015) < 1e-12);
  // Pool B IS boosted above 30 * 0.18 = 5.4
  assert.ok(exact30.meanPoolBInK !== null && exact30.meanPoolBInK > 5.4);
  assert.ok(
    exact30.meanPoolBInK !== null &&
      exact30.meanPoolCInK !== null &&
      Math.abs(exact30.meanPoolAInK + exact30.meanPoolBInK + exact30.meanPoolCInK - 30) < 1e-10
  );

  // K = 140 (>= b = 70): exact solver matches high-N Monte Carlo
  params.budgetK = 140;
  const exact140 = solveFiniteBudgetExact(params);
  assert.equal(exact140.probAtLeastOneAInK, 1.0);
  assert.ok(
    exact140.meanPoolBInK !== null &&
      exact140.meanPoolCInK !== null &&
      Math.abs(exact140.meanPoolAInK + exact140.meanPoolBInK + exact140.meanPoolCInK - 140) < 1e-9
  );

  const acc = createMonteCarloAccumulator(140);
  const rng = createSeededRng(2026);
  runMonteCarloChunk(acc, params, 25000, rng);
  const mc = finalizeMonteCarloSummary(acc);
  assert.ok(Math.abs(exact140.probAtLeastOneMaxOvrInK - mc.probAtLeastOneMaxOvrInK) < 0.01);
  assert.ok(Math.abs(exact140.meanPoolAInK - mc.meanPoolAInK) < 0.03);
  assert.ok(exact140.meanPoolBInK !== null && Math.abs(exact140.meanPoolBInK - mc.meanPoolBInK) < 0.1);
});
