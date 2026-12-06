import { normalizeRates } from './defaults';
import type {
  FiniteBudgetExact,
  MarkovOvrResult,
  MarkovSolution,
  MonteCarloSummary,
  PoolId,
  SimulatorParams,
} from './types';
import type { Language } from '../i18n/translations';

export type FormulaTarget =
  | { kind: 'totalPercent' }
  | { kind: 'poolTotal'; pool: PoolId }
  | { kind: 'internalShare'; offset: number }
  | { kind: 'markovPoolConsolidated'; pool: 'A' | 'B' }
  | { kind: 'markovPoolBase'; pool: 'A' | 'B' }
  | { kind: 'markovPoolExpected'; pool: 'A' | 'B' }
  | { kind: 'markovMaxOvrConsolidated' }
  | { kind: 'markovMaxOvrBase' }
  | { kind: 'markovMaxOvrExpected' }
  | {
      kind: 'markovOvrMetric';
      ovr: number;
      metric: 'baseRate' | 'internalShare' | 'consolidatedRate' | 'pityImpact' | 'expectedPulls';
    }
  | { kind: 'mcSimProbA' }
  | { kind: 'mcExactProbA' }
  | { kind: 'mcSimProbMaxOvr' }
  | { kind: 'mcExactProbMaxOvr' }
  | { kind: 'mcSimMeanYield'; pool: PoolId }
  | { kind: 'mcExactMeanYield' }
  | { kind: 'mcPercentile'; percentile: 'p10' | 'p25' | 'p50' | 'p75' | 'p90' }
  | { kind: 'livePity'; pool: 'A' | 'B'; currentPity: number }
  | { kind: 'liveInventory'; ovr: number; pool: PoolId; count: number; totalPulls: number };

export interface FormulaContext {
  params: SimulatorParams;
  markov: MarkovSolution;
  exactBudget: FiniteBudgetExact;
  mcSummary: MonteCarloSummary | null;
}

export interface FormulaExplanation {
  badge: string;
  title: string;
  resultValue: string;
  formula: string;
  calculation: string;
  explanation: string;
  notes?: string[];
}

function fmtPct(ratio: number, digits = 3): string {
  return `${(ratio * 100).toFixed(digits)}%`;
}

function fmtNum(val: number, digits = 2): string {
  if (!Number.isFinite(val)) return '∞';
  return val.toFixed(digits);
}

export function buildFormulaExplanation(
  target: FormulaTarget,
  ctx: FormulaContext,
  lang: Language
): FormulaExplanation {
  const { params, markov, exactBudget, mcSummary } = ctx;
  const rates = normalizeRates(params.tiers);
  const a = Math.max(1, Math.round(params.pityB || 1));
  const b = Math.max(1, Math.round(params.pityA || 1));
  const k = Math.max(1, Math.round(params.budgetK || 1));
  const isVi = lang === 'vi';
  const drawWord = isVi ? 'lượt' : 'draws';

  switch (target.kind) {
    case 'totalPercent': {
      const sum = rates.totalPercent;
      return {
        badge: isVi ? 'Cấu hình tỷ lệ gốc' : 'Base Drop Rates',
        title: isVi ? 'Tổng tỷ lệ rơi gốc (11 bậc OVR)' : 'Total Base Drop Rate (11 OVR Tiers)',
        resultValue: `${sum.toFixed(2)}%`,
        formula: 'Total(%) = Σ_{i=0..10} r_i',
        calculation: `${rates.poolTotalsPercent.A.toFixed(2)}% (Pool A) + ${rates.poolTotalsPercent.B.toFixed(2)}% (Pool B) + ${rates.poolTotalsPercent.C.toFixed(2)}% (Pool C) = ${sum.toFixed(2)}%`,
        explanation: isVi
          ? 'Tổng phần trăm thô của tất cả 11 bậc OVR từ bảng cấu hình. Nếu tổng khác 100%, bộ giải tự động chia mỗi tỷ lệ cho Tổng(%) để chuẩn hóa tổng xác suất về đúng 100%.'
          : 'Raw sum of all 11 OVR tier rates in the configuration table. If the total differs from 100%, the solver divides each rate by Total(%) so probabilities normalize cleanly to 100%.',
      };
    }

    case 'poolTotal': {
      const poolSum = rates.poolTotalsPercent[target.pool];
      const poolNorm = target.pool === 'A' ? rates.pA : target.pool === 'B' ? rates.pB : rates.pC;
      const tierList = params.tiers
        .filter((t) => t.pool === target.pool)
        .map((t) => `${t.ratePercent}%`)
        .join(' + ');
      return {
        badge: `Pool ${target.pool}`,
        title: isVi
          ? `Tổng tỷ lệ gốc Pool ${target.pool}`
          : `Pool ${target.pool} Total Base Rate`,
        resultValue: `${poolSum.toFixed(2)}%`,
        formula: `Pool_${target.pool}(%) = Σ_{t ∈ Pool ${target.pool}} r_t`,
        calculation: `${tierList} = ${poolSum.toFixed(2)}% (${isVi ? 'chuẩn hóa' : 'normalized'}: ${fmtPct(poolNorm, 2)})`,
        explanation: isVi
          ? `Tổng tỷ lệ thô của các bậc OVR thuộc Pool ${target.pool}. Giá trị chuẩn hóa p_${target.pool} = Pool_${target.pool}(%) / Tổng(%) được dùng làm xác suất gốc mỗi lượt khi chưa kích hoạt bảo hiểm.`
          : `Sum of raw drop rates for OVR tiers belonging to Pool ${target.pool}. The normalized value p_${target.pool} = Pool_${target.pool}(%) / Total(%) serves as the per-draw base probability before pity triggers.`,
      };
    }

    case 'internalShare': {
      const tier = params.tiers.find((t) => t.offset === target.offset) ?? params.tiers[0];
      const ovr = params.maxOvr - tier.offset;
      const poolSum = rates.poolTotalsPercent[tier.pool];
      const entry = rates.poolWeights[tier.pool].find((w) => w.offset === tier.offset);
      const weight = entry?.internalWeight ?? 0;
      return {
        badge: `Pool ${tier.pool}`,
        title: isVi
          ? `Tỷ trọng nội bộ OVR ${ovr} trong Pool ${tier.pool}`
          : `OVR ${ovr} Internal Share inside Pool ${tier.pool}`,
        resultValue: fmtPct(weight, 2),
        formula: `w(OVR ${ovr}) = r(OVR ${ovr}) / Σ_{t ∈ Pool ${tier.pool}} r_t`,
        calculation:
          poolSum > 0
            ? `${tier.ratePercent}% / ${poolSum.toFixed(2)}% = ${fmtPct(weight, 2)}`
            : `1 / ${rates.poolWeights[tier.pool].length} = ${fmtPct(weight, 2)}`,
        explanation: isVi
          ? `Khi một lượt quay trúng Pool ${tier.pool} (dù bằng tỷ lệ gốc hay qua bảo hiểm), thẻ sẽ được chọn bên trong Pool ${tier.pool} theo đúng tỷ trọng nội bộ này.`
          : `Whenever a draw lands on Pool ${tier.pool} (either naturally or via pity guarantee), the specific OVR tier inside Pool ${tier.pool} is sampled according to this internal conditional weight.`,
      };
    }

    case 'markovPoolConsolidated': {
      const isA = target.pool === 'A';
      const cycleLen = markov.expectedPullsA ?? b;
      const hitsPerCycle = isA ? 1 : markov.poolBRate * cycleLen;
      const consRate = isA ? markov.poolARate : markov.poolBRate;
      return {
        badge: 'Markov Renewal-Reward',
        title: isVi
          ? `Consolidated Rate của Pool ${target.pool}`
          : `Pool ${target.pool} Consolidated Rate`,
        resultValue: fmtPct(consRate, 2),
        formula: isA
          ? 'P_eff(A) = 1 / E[L_cycle], với E[L_cycle] = Σ_{i=0..b-1} P(chưa nổ A trước bước i+1)'
          : 'P_eff(B) = E[B_cycle] / E[L_cycle]',
        calculation: isA
          ? `1 / ${fmtNum(cycleLen, 4)} ${drawWord} = ${fmtPct(consRate, 4)} (hiển thị ${fmtPct(consRate, 2)})`
          : `${fmtNum(hitsPerCycle, 4)} / ${fmtNum(cycleLen, 4)} = ${fmtPct(consRate, 4)} (hiển thị ${fmtPct(consRate, 2)})`,
        explanation: isVi
          ? isA
            ? `Theo định lý Renewal-Reward trên chuỗi Markov ${markov.stateCount.toLocaleString('vi-VN')} trạng thái (bảo hiểm A, bảo hiểm B): mỗi lần nổ Pool A (tự nhiên với pA = ${fmtPct(rates.pA, 2)} hoặc Bảo hiểm Pool A ở lượt b = ${b}), cả hai bộ đếm reset về (0, 0). Kỳ vọng độ dài 1 chu kỳ Pool A là E[L] = ${fmtNum(cycleLen, 2)} lượt, suy ra tỷ lệ thực tế dài hạn = 1 / E[L].`
            : `Trong mỗi chu kỳ Pool A dài trung bình E[L] = ${fmtNum(cycleLen, 2)} lượt, bộ giải quy hoạch tiến cộng dồn số lần trúng Pool B qua trạng thái thường (tỷ lệ pB = ${fmtPct(rates.pB, 2)}) và trạng thái kích hoạt Bảo hiểm Pool B tại bộ đếm B = ${a} (tỷ lệ 1 - pA = ${fmtPct(1 - rates.pA, 2)}, trừ trường hợp trùng Bảo hiểm Pool A ở bước ${b}). Tỷ lệ thực tế = E[B_cycle] / E[L].`
          : isA
            ? `By the Markov Renewal-Reward theorem across ${markov.stateCount.toLocaleString('en-US')} (pity_A, pity_B) states: every Pool A hit (natural at pA = ${fmtPct(rates.pA, 2)} or Hard Pity A at draw b = ${b}) resets both counters to (0, 0). The exact expected Pool A cycle length is E[L] = ${fmtNum(cycleLen, 2)} draws, so the stationary effective rate is 1 / E[L].`
            : `Across one expected Pool A renewal cycle of E[L] = ${fmtNum(cycleLen, 2)} draws, the forward pass accumulates Pool B hits from normal draws (rate pB = ${fmtPct(rates.pB, 2)}) and Pity B triggers at pity_B = ${a} (rate 1 - pA = ${fmtPct(1 - rates.pA, 2)}, overridden by Hard Pity A if step = ${b}). Effective rate = E[B_cycle] / E[L].`,
      };
    }

    case 'markovPoolBase': {
      const isA = target.pool === 'A';
      const base = isA ? markov.poolABaseRate : markov.poolBBaseRate;
      const rawPct = isA ? rates.poolTotalsPercent.A : rates.poolTotalsPercent.B;
      return {
        badge: isVi ? 'Tỷ lệ gốc' : 'Base Rate',
        title: isVi ? `Tỷ lệ gốc Pool ${target.pool}` : `Pool ${target.pool} Base Rate`,
        resultValue: fmtPct(base, 2),
        formula: `p_${target.pool} = Pool_${target.pool}(%) / Total(%)`,
        calculation: `${rawPct.toFixed(2)}% / ${rates.totalPercent.toFixed(2)}% = ${fmtPct(base, 2)}`,
        explanation: isVi
          ? `Xác suất trúng Pool ${target.pool} ở một lượt quay bình thường khi chưa chạm ngưỡng bảo hiểm.`
          : `Per-draw probability of hitting Pool ${target.pool} on a normal draw before any pity threshold triggers.`,
      };
    }

    case 'markovPoolExpected': {
      const isA = target.pool === 'A';
      const consRate = isA ? markov.poolARate : markov.poolBRate;
      const exp = isA ? markov.expectedPullsA : markov.expectedPullsB;
      return {
        badge: 'Markov Engine',
        title: isVi
          ? `Kỳ vọng số lượt trung bình / 1 thẻ Pool ${target.pool}`
          : `Expected Average Draws / Pool ${target.pool} Card`,
        resultValue: exp !== null ? `~${fmtNum(exp, 2)} ${drawWord}` : '∞',
        formula: `E[Draws per Pool ${target.pool}] = 1 / P_eff(${target.pool})`,
        calculation:
          consRate > 0
            ? `1 / ${consRate.toFixed(6)} = ${fmtNum(1 / consRate, 2)} ${drawWord}`
            : '0 -> ∞',
        explanation: isVi
          ? `Số lượt quay trung bình để thu được 1 thẻ Pool ${target.pool} tính trên phân phối dừng dài hạn (đã bao gồm đóng góp từ cơ chế bảo hiểm).`
          : `Long-run average number of draws needed per Pool ${target.pool} card under the stationary distribution (including pity guarantees).`,
      };
    }

    case 'markovMaxOvrConsolidated': {
      const maxRow = markov.ovrResults.find((r) => r.offset === 0);
      const q = maxRow?.internalShare ?? 0;
      const cons = maxRow?.consolidatedRate ?? 0;
      return {
        badge: 'Markov Engine',
        title: isVi
          ? `Consolidated Rate của Max OVR ${params.maxOvr}`
          : `Max OVR ${params.maxOvr} Consolidated Rate`,
        resultValue: fmtPct(cons, 2),
        formula: `P_eff(OVR ${params.maxOvr}) = P_eff(A) × w(OVR ${params.maxOvr})`,
        calculation: `${fmtPct(markov.poolARate, 4)} × ${fmtPct(q, 2)} = ${fmtPct(cons, 4)} (${fmtPct(cons, 2)})`,
        explanation: isVi
          ? `Mọi thẻ Pool A (kể cả thẻ ra từ Bảo hiểm Pool A ở lượt b = ${b}) đều chia tỷ lệ nội bộ cho từng bậc OVR trong Pool A. Do đó tỷ lệ thực tế của Max OVR ${params.maxOvr} bằng Consolidated Rate của Pool A nhân với tỷ trọng nội bộ của OVR ${params.maxOvr}.`
          : `Every Pool A card (including Hard Pity A at draw b = ${b}) samples its OVR using Pool A's internal weights. Therefore Max OVR ${params.maxOvr}'s consolidated rate equals Pool A's consolidated rate multiplied by its internal share.`,
      };
    }

    case 'markovMaxOvrBase': {
      const maxRow = markov.ovrResults.find((r) => r.offset === 0);
      const base = maxRow?.baseRate ?? 0;
      const rawTier = params.tiers.find((t) => t.offset === 0)?.ratePercent ?? 0;
      return {
        badge: isVi ? 'Tỷ lệ gốc' : 'Base Rate',
        title: isVi
          ? `Tỷ lệ gốc Max OVR ${params.maxOvr}`
          : `Max OVR ${params.maxOvr} Base Rate`,
        resultValue: fmtPct(base, 2),
        formula: `p(OVR ${params.maxOvr}) = r(OVR ${params.maxOvr}) / Total(%)`,
        calculation: `${rawTier.toFixed(2)}% / ${rates.totalPercent.toFixed(2)}% = ${fmtPct(base, 2)}`,
        explanation: isVi
          ? `Tỷ lệ rơi gốc ở lượt thường (chưa tính bảo hiểm) của bậc OVR cao nhất ${params.maxOvr}.`
          : `Normal per-draw base probability (excluding pity guarantees) for the top OVR tier ${params.maxOvr}.`,
      };
    }

    case 'markovMaxOvrExpected': {
      const maxRow = markov.ovrResults.find((r) => r.offset === 0);
      const cons = maxRow?.consolidatedRate ?? 0;
      const exp = maxRow?.expectedPulls ?? null;
      return {
        badge: 'Markov Engine',
        title: isVi
          ? `Kỳ vọng số lượt / 1 thẻ OVR ${params.maxOvr}`
          : `Expected Draws / OVR ${params.maxOvr} Card`,
        resultValue: exp !== null ? `~${fmtNum(exp, 1)} ${drawWord}` : '∞',
        formula: `E[Draws per OVR ${params.maxOvr}] = 1 / P_eff(OVR ${params.maxOvr})`,
        calculation:
          cons > 0 ? `1 / ${cons.toFixed(6)} = ${fmtNum(1 / cons, 1)} ${drawWord}` : '0 -> ∞',
        explanation: isVi
          ? `Số lượt quay trung bình dài hạn để nhận được 1 thẻ Max OVR ${params.maxOvr}, đã tính hiệu quả tăng tỷ lệ từ Bảo hiểm Pool A.`
          : `Long-run average number of draws per Max OVR ${params.maxOvr} card, accounting for Hard Pity A uplift.`,
      };
    }

    case 'markovOvrMetric': {
      const row: MarkovOvrResult =
        markov.ovrResults.find((r) => r.ovr === target.ovr) ?? markov.ovrResults[0];
      const poolRate =
        row.pool === 'A'
          ? markov.poolARate
          : row.pool === 'B'
            ? markov.poolBRate
            : markov.poolCRate;
      const rawTier = params.tiers.find((t) => t.offset === row.offset)?.ratePercent ?? 0;

      if (target.metric === 'baseRate') {
        return {
          badge: `OVR ${row.ovr} · Pool ${row.pool}`,
          title: isVi ? `Tỷ lệ gốc OVR ${row.ovr}` : `OVR ${row.ovr} Base Rate`,
          resultValue: fmtPct(row.baseRate, 3),
          formula: `p(OVR ${row.ovr}) = r(OVR ${row.ovr}) / Total(%)`,
          calculation: `${rawTier.toFixed(2)}% / ${rates.totalPercent.toFixed(2)}% = ${fmtPct(row.baseRate, 3)}`,
          explanation: isVi
            ? `Tỷ lệ chuẩn hóa của OVR ${row.ovr} ở lượt quay thường không kích hoạt bảo hiểm.`
            : `Normalized base drop probability for OVR ${row.ovr} on a normal draw without pity.`,
        };
      }
      if (target.metric === 'internalShare') {
        const poolSum = rates.poolTotalsPercent[row.pool];
        return {
          badge: `OVR ${row.ovr} · Pool ${row.pool}`,
          title: isVi
            ? `Tỷ trọng nội bộ OVR ${row.ovr}`
            : `OVR ${row.ovr} Internal Share`,
          resultValue: fmtPct(row.internalShare, 2),
          formula: `w(OVR ${row.ovr}) = r(OVR ${row.ovr}) / Pool_${row.pool}(%)`,
          calculation: `${rawTier.toFixed(2)}% / ${poolSum.toFixed(2)}% = ${fmtPct(row.internalShare, 2)}`,
          explanation: isVi
            ? `Xác suất có điều kiện chọn trúng OVR ${row.ovr} khi lượt quay đã rơi vào Pool ${row.pool}.`
            : `Conditional probability of obtaining OVR ${row.ovr} once the draw lands in Pool ${row.pool}.`,
        };
      }
      if (target.metric === 'consolidatedRate') {
        return {
          badge: `Markov Engine · OVR ${row.ovr}`,
          title: isVi
            ? `Consolidated Rate của OVR ${row.ovr}`
            : `OVR ${row.ovr} Consolidated Rate`,
          resultValue: fmtPct(row.consolidatedRate, 3),
          formula: `P_eff(OVR ${row.ovr}) = P_eff(Pool ${row.pool}) × w(OVR ${row.ovr})`,
          calculation: `${fmtPct(poolRate, 3)} × ${fmtPct(row.internalShare, 2)} = ${fmtPct(row.consolidatedRate, 3)}`,
          explanation: isVi
            ? `Tỷ lệ thực tế dài hạn của OVR ${row.ovr} sau khi gộp ảnh hưởng của Bảo hiểm Pool A (b = ${b}) và Bảo hiểm Pool B (a = ${a}).`
            : `Effective long-run drop rate of OVR ${row.ovr} after combining Pool A Pity (b = ${b}) and Pool B Pity (a = ${a}).`,
        };
      }
      if (target.metric === 'pityImpact') {
        const diff = row.consolidatedRate - row.baseRate;
        const rel = row.baseRate > 0 ? (diff / row.baseRate) * 100 : 0;
        const sign = diff >= 0 ? '+' : '';
        return {
          badge: `OVR ${row.ovr} · Pool ${row.pool}`,
          title: isVi
            ? `Tác động của bảo hiểm lên OVR ${row.ovr}`
            : `Pity Uplift on OVR ${row.ovr}`,
          resultValue: `${sign}${(diff * 100).toFixed(3)}% (${sign}${rel.toFixed(1)}%)`,
          formula: 'Δ = P_eff - p_base ;  %Thay đổi = (Δ / p_base) × 100%',
          calculation: `${fmtPct(row.consolidatedRate, 3)} - ${fmtPct(row.baseRate, 3)} = ${sign}${(diff * 100).toFixed(3)}% (${sign}${rel.toFixed(1)}%)`,
          explanation: isVi
            ? row.pool === 'C'
              ? 'Pool C bị triệt tiêu ở các lượt kích hoạt Bảo hiểm Pool A hoặc Bảo hiểm Pool B để nhường xác suất cho Pool A và Pool B, nên tỷ lệ thực tế của Pool C giảm nhẹ so với tỷ lệ gốc.'
              : `Cơ chế bảo hiểm cộng thêm xác suất đảm bảo vào Pool ${row.pool}, giúp tỷ lệ thực tế tăng tương ứng so với tỷ lệ gốc.`
            : row.pool === 'C'
              ? 'Pool C is suppressed whenever Hard Pity A or Pity B triggers to make room for Pool A and Pool B, causing its consolidated rate to dip slightly below base rate.'
              : `Pity guarantees inject forced hits into Pool ${row.pool}, boosting its effective rate above the raw base drop rate.`,
        };
      }
      // expectedPulls
      return {
        badge: `OVR ${row.ovr} · Pool ${row.pool}`,
        title: isVi
          ? `Kỳ vọng số lượt cho OVR ${row.ovr}`
          : `Expected Draws for OVR ${row.ovr}`,
        resultValue:
          row.expectedPulls !== null ? `~${fmtNum(row.expectedPulls, 2)} ${drawWord}` : '∞',
        formula: `E[Draws] = 1 / P_eff(OVR ${row.ovr})`,
        calculation:
          row.consolidatedRate > 0
            ? `1 / ${row.consolidatedRate.toFixed(6)} = ${fmtNum(1 / row.consolidatedRate, 2)} ${drawWord}`
            : '0 -> ∞',
        explanation: isVi
          ? `Trung bình số lượt cần quay để ra 1 thẻ OVR ${row.ovr} xét trên chuỗi chu kỳ dài hạn.`
          : `Long-run average number of draws needed to obtain 1 card of OVR ${row.ovr}.`,
      };
    }

    case 'mcSimProbA': {
      const n = mcSummary?.iterationsRun ?? params.iterationsN;
      const prob = mcSummary?.probAtLeastOneAInK ?? 0;
      const hits = Math.round(prob * n);
      return {
        badge: 'Monte Carlo',
        title: isVi
          ? `Xác suất mô phỏng ≥ 1 thẻ Pool A (trong ${k} lượt)`
          : `Simulated Chance ≥ 1 Pool A Card (in ${k} draws)`,
        resultValue: fmtPct(prob, 2),
        formula: 'P_MC(≥1 Pool A trong K) = Số kịch bản trúng ≥1 Pool A / N',
        calculation: `${hits.toLocaleString(isVi ? 'vi-VN' : 'en-US')} / ${n.toLocaleString(isVi ? 'vi-VN' : 'en-US')} = ${fmtPct(prob, 2)}`,
        explanation: isVi
          ? `Chạy ${n.toLocaleString('vi-VN')} kịch bản ngẫu nhiên độc lập bắt đầu từ (bảo hiểm A = 0, bảo hiểm B = 0), mỗi kịch bản quay K = ${k} lượt theo đúng máy trạng thái bảo hiểm. Kết quả có dao động ngẫu nhiên nhỏ quanh giá trị lý thuyết (${fmtPct(exactBudget.probAtLeastOneAInK, 2)}).`
          : `Simulates ${n.toLocaleString('en-US')} independent runs starting at (pity_A = 0, pity_B = 0) for K = ${k} draws using the exact pity state machine. Small deviations from the exact theoretical value (${fmtPct(exactBudget.probAtLeastOneAInK, 2)}) come from Monte Carlo sampling variance.`,
      };
    }

    case 'mcExactProbA': {
      const prob = exactBudget.probAtLeastOneAInK;
      const pA = rates.pA;
      return {
        badge: isVi ? 'Lý thuyết chính xác' : 'Exact Theoretical',
        title: isVi
          ? `Xác suất lý thuyết ≥ 1 thẻ Pool A (K = ${k})`
          : `Exact Chance ≥ 1 Pool A Card (K = ${k})`,
        resultValue: fmtPct(prob, 2),
        formula:
          k >= b
            ? isVi
              ? 'K ≥ b  ⇒  P_exact(≥1 Pool A) = 100% (Bảo hiểm Pool A)'
              : 'K ≥ b  ⇒  P_exact(≥1 Pool A) = 100% (Hard Pity A)'
            : 'K < b  ⇒  P_exact(≥1 Pool A) = 1 - (1 - p_A)^K',
        calculation:
          k >= b
            ? `K = ${k} ≥ b = ${b} ⇒ 100.00%`
            : `1 - (1 - ${pA.toFixed(4)})^${k} = ${fmtPct(prob, 4)} (${fmtPct(prob, 2)})`,
        explanation: isVi
          ? k >= b
            ? `Vì số lượt K = ${k} lớn hơn hoặc bằng ngưỡng Bảo hiểm Pool A (b = ${b}), chắc chắn 100% bạn sẽ trúng ít nhất 1 thẻ Pool A.`
            : `Vì K = ${k} < b = ${b}, Bảo hiểm Pool A không bao giờ kịp kích hoạt trong K lượt đầu. Ngoài ra, Bảo hiểm Pool B (a = ${a}) vẫn giữ nguyên tỷ lệ Pool A = p_A, nên xác suất hoàn toàn không bị ảnh hưởng bởi bảo hiểm.`
          : k >= b
            ? `Because budget K = ${k} meets or exceeds Pool A Pity (b = ${b}), at least 1 Pool A card is 100% guaranteed.`
            : `Since K = ${k} < b = ${b}, Hard Pity A cannot trigger within K draws. Furthermore, Pool B Pity (a = ${a}) preserves Pool A's base rate p_A, so this probability has zero pity uplift.`,
      };
    }

    case 'mcSimProbMaxOvr': {
      const n = mcSummary?.iterationsRun ?? params.iterationsN;
      const prob = mcSummary?.probAtLeastOneMaxOvrInK ?? 0;
      const hits = Math.round(prob * n);
      return {
        badge: 'Monte Carlo',
        title: isVi
          ? `Xác suất mô phỏng ≥ 1 OVR ${params.maxOvr} (trong ${k} lượt)`
          : `Simulated Chance ≥ 1 OVR ${params.maxOvr} (in ${k} draws)`,
        resultValue: fmtPct(prob, 2),
        formula: `P_MC(≥1 OVR ${params.maxOvr}) = Số kịch bản trúng ≥1 OVR ${params.maxOvr} trong K lượt / N`,
        calculation: `${hits.toLocaleString(isVi ? 'vi-VN' : 'en-US')} / ${n.toLocaleString(isVi ? 'vi-VN' : 'en-US')} = ${fmtPct(prob, 2)}`,
        explanation: isVi
          ? `Đếm tỷ lệ các kịch bản (trên tổng N = ${n.toLocaleString('vi-VN')}) xuất hiện ít nhất 1 thẻ OVR ${params.maxOvr} trong K = ${k} lượt quay đầu tiên. Đối chiếu với lý thuyết chính xác: ${fmtPct(exactBudget.probAtLeastOneMaxOvrInK, 2)}.`
          : `Fraction of N = ${n.toLocaleString('en-US')} simulated runs that obtain at least one OVR ${params.maxOvr} card within the first K = ${k} draws. Exact theoretical baseline: ${fmtPct(exactBudget.probAtLeastOneMaxOvrInK, 2)}.`,
      };
    }

    case 'mcExactProbMaxOvr': {
      const prob = exactBudget.probAtLeastOneMaxOvrInK;
      const q = rates.poolWeights.A.find((w) => w.offset === 0)?.internalWeight ?? 0;
      const pMax = rates.pA * q;
      return {
        badge: isVi ? 'Lý thuyết chính xác' : 'Exact Theoretical',
        title: isVi
          ? `Xác suất lý thuyết ≥ 1 OVR ${params.maxOvr} (K = ${k})`
          : `Exact Chance ≥ 1 OVR ${params.maxOvr} (K = ${k})`,
        resultValue: fmtPct(prob, 2),
        formula:
          k < b
            ? `K < b  ⇒  P_exact = 1 - (1 - p_A × w_max)^K`
            : isVi
              ? `K ≥ b  ⇒  Quy hoạch động chính xác 1D trên bộ đếm A ∈ [0..b-1]: P_exact = 1 - Σ dp_K(bảo hiểm A)`
              : `K ≥ b  ⇒  Exact 1D DP over pity_A ∈ [0..b-1]: P_exact = 1 - Σ dp_K(pity_A)`,
        calculation:
          k < b
            ? `1 - (1 - ${rates.pA.toFixed(4)} × ${q.toFixed(4)})^${k} = 1 - (1 - ${pMax.toFixed(5)})^${k} = ${fmtPct(prob, 4)} (${fmtPct(prob, 2)})`
            : isVi
              ? `DP chính xác qua K = ${k} bước với b = ${b}, p_A = ${fmtPct(rates.pA, 2)}, w_max = ${fmtPct(q, 1)} ⇒ ${fmtPct(prob, 2)}`
              : `Exact DP over K = ${k} steps with b = ${b}, p_A = ${fmtPct(rates.pA, 2)}, w_max = ${fmtPct(q, 1)} ⇒ ${fmtPct(prob, 2)}`,
        explanation: isVi
          ? k < b
            ? `Khi K < b, chưa thể chạm Bảo hiểm Pool A nên xác suất trúng OVR ${params.maxOvr} ở mỗi lượt luôn bằng p_A × w_max = ${fmtPct(pMax, 3)}.`
            : `Khi K ≥ b, bộ giải tính chính xác phân phối xác suất chưa trúng OVR ${params.maxOvr} qua từng bước t = 1..K (bao gồm các lần chạm Bảo hiểm Pool A nhưng quay trượt sang OVR ${params.maxOvr - 1} hoặc ${params.maxOvr - 2} theo tỷ trọng 1 - w_max).`
          : k < b
            ? `When K < b, Hard Pity A never triggers, so each draw independently hits OVR ${params.maxOvr} with probability p_A × w_max = ${fmtPct(pMax, 3)}.`
            : `When K ≥ b, exact 1D dynamic programming tracks the probability mass that has not yet hit OVR ${params.maxOvr} across steps t = 1..K, accounting for Hard Pity A resets that land on other Pool A tiers.`,
      };
    }

    case 'mcSimMeanYield': {
      const n = mcSummary?.iterationsRun ?? params.iterationsN;
      const mean =
        target.pool === 'A'
          ? mcSummary?.meanPoolAInK ?? 0
          : target.pool === 'B'
            ? mcSummary?.meanPoolBInK ?? 0
            : mcSummary?.meanPoolCInK ?? 0;
      const totalCards = Math.round(mean * n);
      return {
        badge: 'Monte Carlo',
        title: isVi
          ? `Sản lượng mô phỏng trung bình Pool ${target.pool} (${k} lượt)`
          : `Simulated Mean Pool ${target.pool} Yield (${k} draws)`,
        resultValue: `${mean.toFixed(2)} ${isVi ? 'thẻ' : 'cards'}`,
        formula: `Mean_MC(Pool ${target.pool}) = Tổng số thẻ Pool ${target.pool} trong K lượt / N`,
        calculation: `≈ ${totalCards.toLocaleString(isVi ? 'vi-VN' : 'en-US')} / ${n.toLocaleString(isVi ? 'vi-VN' : 'en-US')} = ${mean.toFixed(3)} (hiển thị ${mean.toFixed(2)})`,
        explanation: isVi
          ? `Số thẻ Pool ${target.pool} trung bình nhận được trong K = ${k} lượt quay đầu tiên (bắt đầu từ bộ đếm bảo hiểm = 0) qua N = ${n.toLocaleString('vi-VN')} kịch bản mô phỏng.`
          : `Average number of Pool ${target.pool} cards obtained in the first K = ${k} draws (starting from pity = 0) across N = ${n.toLocaleString('en-US')} simulated runs.`,
      };
    }

    case 'mcExactMeanYield': {
      const eA = exactBudget.meanPoolAInK;
      const eB = exactBudget.meanPoolBInK;
      const eC = exactBudget.meanPoolCInK;
      const formula = isVi
        ? k < a && k < b
          ? 'K < a và K < b  ⇒  E[A] = K×p_A,  E[B] = K×p_B,  E[C] = K×p_C'
          : k < b
            ? 'K < b  ⇒  E[A] = K×p_A;  E[B], E[C] tính bằng DP 1D trên bảo hiểm B ∈ [0..a-1]'
            : 'K ≥ b  ⇒  Quy hoạch động chính xác 2D trên trạng thái (bảo hiểm A, bảo hiểm B) qua K bước'
        : k < a && k < b
          ? 'K < a and K < b  ⇒  E[A] = K×p_A,  E[B] = K×p_B,  E[C] = K×p_C'
          : k < b
            ? 'K < b  ⇒  E[A] = K×p_A;  E[B], E[C] via 1D DP over pity_B ∈ [0..a-1]'
            : 'K ≥ b  ⇒  Exact 2D DP over (pity_A, pity_B) states across K draws';
      const calc = `E[A] = ${eA.toFixed(3)},  E[B] = ${eB !== null ? eB.toFixed(3) : '—'},  E[C] = ${eC !== null ? eC.toFixed(3) : '—'}`;
      return {
        badge: isVi ? 'Lý thuyết chính xác' : 'Exact Theoretical',
        title: isVi
          ? `Sản lượng lý thuyết chính xác (${k} lượt)`
          : `Exact Theoretical Mean Yield (${k} draws)`,
        resultValue: `A: ${eA.toFixed(3)} · B: ${eB !== null ? eB.toFixed(3) : '—'} · C: ${eC !== null ? eC.toFixed(3) : '—'}`,
        formula,
        calculation: calc,
        explanation: isVi
          ? k < a && k < b
            ? `Vì K = ${k} nhỏ hơn cả Bảo hiểm Pool B (a = ${a}) và Bảo hiểm Pool A (b = ${b}), không có bất kỳ lượt bảo hiểm nào kịp kích hoạt trong K lượt, nên sản lượng kỳ vọng bằng đúng K × tỷ lệ gốc.`
            : k < b
              ? `Vì a ≤ K < b, Bảo hiểm Pool B đã làm tăng số thẻ Pool B (và giảm Pool C), trong khi Pool A vẫn giữ nguyên K × p_A = ${eA.toFixed(3)}.`
              : `Vì K ≥ b, cả Bảo hiểm Pool A và Bảo hiểm Pool B đều tham gia cộng dồn qua quy hoạch động chính xác 2D trên K = ${k} lượt bắt đầu từ (0, 0).`
          : k < a && k < b
            ? `Since K = ${k} is strictly below both Pool B Pity (a = ${a}) and Pool A Pity (b = ${b}), no pity triggers in K draws, so expected yields equal K × base rate.`
            : k < b
              ? `Because a ≤ K < b, Pool B Pity boosts Pool B yield (at Pool C's expense), while Pool A remains unaffected at K × p_A = ${eA.toFixed(3)}.`
              : `With K ≥ b, exact 2D dynamic programming over (pity_A, pity_B) tracks both pity resets across K = ${k} draws starting from (0, 0).`,
      };
    }

    case 'mcPercentile': {
      const n = mcSummary?.iterationsRun ?? params.iterationsN;
      const pctMap = { p10: 0.1, p25: 0.25, p50: 0.5, p75: 0.75, p90: 0.9 };
      const qVal = pctMap[target.percentile];
      const pctInt = Math.round(qVal * 100);
      const restPct = 100 - pctInt;
      const val = mcSummary?.luckPercentilesMaxOvr[target.percentile] ?? 0;
      const tierTagMap = {
        p10: isVi ? 'Rất may' : 'Very lucky',
        p25: isVi ? 'May mắn' : 'Lucky',
        p50: isVi ? 'Trung bình' : 'Median',
        p75: isVi ? 'Khá lâu' : 'Slow',
        p90: isVi ? 'Kém may' : 'Unlucky',
      };
      return {
        badge: 'Monte Carlo',
        title: isVi
          ? `Mốc ${pctInt}% người chơi trúng OVR ${params.maxOvr} (${tierTagMap[target.percentile]})`
          : `${pctInt}% Milestone — First OVR ${params.maxOvr} (${tierTagMap[target.percentile]})`,
        resultValue: val > 0 ? `${val} ${drawWord}` : '—',
        formula: isVi
          ? `Phân vị ${pctInt}% = Số lượt ở vị trí ${pctInt}% khi xếp tất cả kịch bản từ trúng sớm nhất → muộn nhất`
          : `P${pctInt} = Draw count at the ${pctInt}% rank when sorting all runs from earliest → latest first hit`,
        calculation:
          val > 0
            ? isVi
              ? `Trong ${n.toLocaleString('vi-VN')} kịch bản quay từ đầu, xếp thứ tự từ người trúng sớm nhất đến muộn nhất rồi lấy mốc ${pctInt}% ⇒ lượt thứ ${val}.`
              : `Across ${n.toLocaleString('en-US')} simulated runs from scratch, sort all 1st-hit draw counts ascending and read the ${pctInt}% rank ⇒ draw #${val}.`
            : isVi
              ? `Chưa đủ kịch bản trúng OVR ${params.maxOvr} trong ${n.toLocaleString('vi-VN')} lần chạy.`
              : `Not enough runs pulled OVR ${params.maxOvr} across ${n.toLocaleString('en-US')} simulations.`,
        explanation:
          val > 0
            ? isVi
              ? `Hãy tưởng tượng 100 người cùng quay từ đầu (bộ đếm bảo hiểm = 0): sẽ có ${pctInt} người may mắn nhất trúng được thẻ OVR ${params.maxOvr} đầu tiên trong vòng ≤ ${val} lượt (từ lượt 1 đến lượt ${val}). ${restPct} người còn lại sẽ cần nhiều hơn ${val} lượt.`
              : `Imagine 100 players starting from zero pity: the luckier ${pctInt} players pull their first OVR ${params.maxOvr} card within ≤ ${val} draws, while the remaining ${restPct} players need more than ${val} draws.`
            : isVi
              ? `Không có dữ liệu phân vị do tỷ lệ trúng thẻ OVR ${params.maxOvr} đang bằng 0.`
              : `No percentile available because the OVR ${params.maxOvr} drop rate is zero.`,
      };
    }

    case 'livePity': {
      const isA = target.pool === 'A';
      const limit = isA ? b : a;
      const pct = Math.min(100, (target.currentPity / limit) * 100);
      const remaining = Math.max(0, limit - target.currentPity);
      return {
        badge: 'Live Draft State Machine',
        title: isVi
          ? `Tiến độ Bảo hiểm Pool ${target.pool}`
          : `Pool ${target.pool} Pity Progress`,
        resultValue: `${target.currentPity} / ${limit} (${pct.toFixed(1)}%)`,
        formula: isVi
          ? `Progress(%) = min(100%, bảo hiểm_${target.pool} / ${isA ? 'b' : 'a'} × 100%) ;  Còn lại = max(0, ${isA ? 'b' : 'a'} - bảo hiểm_${target.pool})`
          : `Progress(%) = min(100%, pity_${target.pool} / ${isA ? 'b' : 'a'} × 100%) ;  Remaining = max(0, ${isA ? 'b' : 'a'} - pity_${target.pool})`,
        calculation: `${target.currentPity} / ${limit} × 100% = ${pct.toFixed(1)}% (${isVi ? 'còn' : 'remaining'}: ${remaining} ${drawWord})`,
        explanation: isVi
          ? isA
            ? `Bộ đếm bảo hiểm A tăng +1 trước mỗi lượt quay. Khi đạt b = ${b}, lượt đó chắc chắn ra Pool A (ưu tiên 100% kể cả khi trùng Bảo hiểm Pool B) và reset cả bảo hiểm A lẫn bảo hiểm B về 0.`
            : `Bộ đếm bảo hiểm B tăng +1 trước mỗi lượt quay. Khi đạt a = ${a} (mà bảo hiểm A < b), Pool C bị triệt tiêu vào Pool B (1 - p_A) còn Pool A vẫn giữ nguyên p_A. Trúng Pool B chỉ reset bảo hiểm B về 0.`
          : isA
            ? `pity_A increments by +1 before each draw. Upon reaching b = ${b}, Pool A is 100% guaranteed (strictly overriding Pity B if both collide), resetting both pity_A and pity_B to 0.`
            : `pity_B increments by +1 before each draw. Upon reaching a = ${a} (while pity_A < b), Pool C is suppressed into Pool B (1 - p_A) while Pool A keeps base rate p_A. Hitting Pool B resets pity_B only.`,
      };
    }

    case 'liveInventory': {
      const share = target.totalPulls > 0 ? (target.count / target.totalPulls) * 100 : 0;
      const markovRow = markov.ovrResults.find((r) => r.ovr === target.ovr);
      return {
        badge: 'Live Draft Inventory',
        title: isVi
          ? `Thống kê mở thẻ OVR ${target.ovr} (Pool ${target.pool})`
          : `Drawn OVR ${target.ovr} Stats (Pool ${target.pool})`,
        resultValue: `${target.count} (${share.toFixed(1)}%)`,
        formula: 'Tỷ lệ thực nghiệm(%) = (Số thẻ OVR / Tổng số lượt đã quay) × 100%',
        calculation:
          target.totalPulls > 0
            ? `(${target.count} / ${target.totalPulls}) × 100% = ${share.toFixed(2)}% (hiển thị ${share.toFixed(1)}%)`
            : `0 / 0 = 0.0%`,
        explanation: isVi
          ? `Tỷ lệ xuất hiện thực tế trong phiên quay thử hiện tại.${markovRow ? ` Khi số lượt quay đủ lớn, tỷ lệ này sẽ hội tụ về Consolidated Rate Markov (${fmtPct(markovRow.consolidatedRate, 3)}).` : ''}`
          : `Empirical hit share observed in your current live session.${markovRow ? ` Over many draws, this converges toward the Markov Consolidated Rate (${fmtPct(markovRow.consolidatedRate, 3)}).` : ''}`,
      };
    }
  }
}
