import test from 'node:test';
import assert from 'node:assert/strict';
import { createDefaultParams } from './defaults';
import { buildFormulaExplanation, type FormulaTarget } from './formulaExplanations';
import {
  createMonteCarloAccumulator,
  finalizeMonteCarloSummary,
  runMonteCarloChunk,
  solveFiniteBudgetExact,
  solveMarkovExact,
} from './gachaMath';

test('buildFormulaExplanation produces valid formulas and substituted calculations for all computed targets in vi and en', () => {
  const params = createDefaultParams();
  const markov = solveMarkovExact(params);
  const exactBudget = solveFiniteBudgetExact(params);
  const acc = createMonteCarloAccumulator(params.budgetK);
  runMonteCarloChunk(acc, params, 200, () => 0.5);
  const mcSummary = finalizeMonteCarloSummary(acc);

  const ctx = { params, markov, exactBudget, mcSummary };

  const targets: FormulaTarget[] = [
    { kind: 'totalPercent' },
    { kind: 'poolTotal', pool: 'A' },
    { kind: 'poolTotal', pool: 'B' },
    { kind: 'poolTotal', pool: 'C' },
    { kind: 'internalShare', offset: 0 },
    { kind: 'markovPoolConsolidated', pool: 'A' },
    { kind: 'markovPoolConsolidated', pool: 'B' },
    { kind: 'markovPoolBase', pool: 'A' },
    { kind: 'markovPoolExpected', pool: 'A' },
    { kind: 'markovMaxOvrConsolidated' },
    { kind: 'markovMaxOvrBase' },
    { kind: 'markovMaxOvrExpected' },
    { kind: 'markovOvrMetric', ovr: 123, metric: 'baseRate' },
    { kind: 'markovOvrMetric', ovr: 123, metric: 'internalShare' },
    { kind: 'markovOvrMetric', ovr: 123, metric: 'consolidatedRate' },
    { kind: 'markovOvrMetric', ovr: 117, metric: 'pityImpact' },
    { kind: 'markovOvrMetric', ovr: 123, metric: 'expectedPulls' },
    { kind: 'mcSimProbA' },
    { kind: 'mcExactProbA' },
    { kind: 'mcSimProbMaxOvr' },
    { kind: 'mcExactProbMaxOvr' },
    { kind: 'mcSimMeanYield', pool: 'B' },
    { kind: 'mcExactMeanYield' },
    { kind: 'mcPercentile', percentile: 'p25' },
    { kind: 'mcPercentile', percentile: 'p50' },
    { kind: 'mcPercentile', percentile: 'p90' },
    { kind: 'livePity', pool: 'A', currentPity: 12 },
    { kind: 'livePity', pool: 'B', currentPity: 4 },
    { kind: 'liveInventory', ovr: 123, pool: 'A', count: 1, totalPulls: 10 },
  ];

  for (const lang of ['vi', 'en'] as const) {
    for (const t of targets) {
      const info = buildFormulaExplanation(t, ctx, lang);
      assert.ok(info.badge.length > 0);
      assert.ok(info.title.length > 0);
      assert.ok(info.resultValue.length > 0);
      assert.ok(info.formula.length > 0);
      assert.ok(info.calculation.length > 0);
      assert.ok(info.explanation.length > 0);
    }
  }

  // Verify K < b branch explains no-pity exact closed form
  const k1Params = { ...params, budgetK: 1 };
  const k1Exact = solveFiniteBudgetExact(k1Params);
  const k1Info = buildFormulaExplanation(
    { kind: 'mcExactProbA' },
    { params: k1Params, markov, exactBudget: k1Exact, mcSummary },
    'vi'
  );
  assert.ok(k1Info.formula.includes('1 - (1 - p_A)^K'));
  assert.equal(k1Info.resultValue, '1.50%');
});
