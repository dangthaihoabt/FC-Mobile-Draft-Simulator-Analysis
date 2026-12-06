import React, { useMemo, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import type { FormulaTarget } from '../engine/formulaExplanations';
import type {
  CumulativePoint,
  FiniteBudgetExact,
  MonteCarloSummary,
  SimulatorParams,
} from '../engine/types';
import { TRANSLATIONS, type Language } from '../i18n/translations';

interface MonteCarloTabProps {
  params: SimulatorParams;
  summary: MonteCarloSummary | null;
  exactBudget: FiniteBudgetExact;
  progress: number; // 0..1
  isRunning: boolean;
  lang: Language;
  onRerun: () => void;
  onInspectFormula: (target: FormulaTarget) => void;
}

export const MonteCarloTab: React.FC<MonteCarloTabProps> = ({
  params,
  summary,
  exactBudget,
  progress,
  isRunning,
  lang,
  onRerun,
  onInspectFormula,
}) => {
  const t = TRANSLATIONS[lang].monteCarlo;
  const locale = lang === 'vi' ? 'vi-VN' : 'en-US';
  const curve = summary?.cumulativeCurve ?? [];
  const horizonPoolA = Math.max(params.budgetK, 140);
  const horizonMaxOvr = summary?.curveHorizon ?? Math.max(params.budgetK, 700);

  // Reference multiples of b (Pool A Pity) inside each curve horizon
  const pityMilestonesA = useMemo(() => {
    const marks: number[] = [];
    if (params.pityA >= 1) {
      const step = params.pityA < 20 ? params.pityA * Math.ceil(20 / params.pityA) : params.pityA;
      for (let m = step; m <= horizonPoolA; m += step) {
        marks.push(m);
        if (marks.length >= 8) break;
      }
    }
    return marks;
  }, [params.pityA, horizonPoolA]);

  const pityMilestonesMaxOvr = useMemo(() => {
    const marks: number[] = [];
    if (params.pityA >= 1) {
      const step = params.pityA < 35 ? params.pityA * Math.ceil(35 / params.pityA) : params.pityA;
      for (let m = step; m <= horizonMaxOvr; m += step) {
        marks.push(m);
        if (marks.length >= 12) break;
      }
    }
    return marks;
  }, [params.pityA, horizonMaxOvr]);

  const [hoveredPullA, setHoveredPullA] = useState<number | null>(null);
  const [hoveredPullMaxOvr, setHoveredPullMaxOvr] = useState<number | null>(null);

  const hoveredPointA: CumulativePoint | null = useMemo(() => {
    if (curve.length === 0) return null;
    const target = hoveredPullA === null ? Math.min(params.budgetK, horizonPoolA) : hoveredPullA;
    let best = curve[0];
    let bestDist = Math.abs(best.pull - target);
    for (let i = 1; i < curve.length; i++) {
      if (curve[i].pull > horizonPoolA) break;
      const dist = Math.abs(curve[i].pull - target);
      if (dist < bestDist) {
        best = curve[i];
        bestDist = dist;
      }
    }
    return best;
  }, [curve, hoveredPullA, params.budgetK, horizonPoolA]);

  const hoveredPointMaxOvr: CumulativePoint | null = useMemo(() => {
    if (curve.length === 0) return null;
    const target = hoveredPullMaxOvr === null ? Math.min(params.budgetK, horizonMaxOvr) : hoveredPullMaxOvr;
    let best = curve[0];
    let bestDist = Math.abs(best.pull - target);
    for (let i = 1; i < curve.length; i++) {
      if (curve[i].pull > horizonMaxOvr) break;
      const dist = Math.abs(curve[i].pull - target);
      if (dist < bestDist) {
        best = curve[i];
        bestDist = dist;
      }
    }
    return best;
  }, [curve, hoveredPullMaxOvr, params.budgetK, horizonMaxOvr]);

  // SVG dimensions
  const svgW = 800;
  const svgH = 310;
  const padL = 52;
  const padR = 24;
  const padT = 22;
  const padB = 38;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const toXA = (pull: number) =>
    padL + ((pull - 1) / Math.max(1, horizonPoolA - 1)) * plotW;
  const toXMaxOvr = (pull: number) =>
    padL + ((pull - 1) / Math.max(1, horizonMaxOvr - 1)) * plotW;
  const toY = (prob: number) => padT + (1 - prob) * plotH;

  const pathA = useMemo(() => {
    if (curve.length === 0) return '';
    return curve
      .filter((pt) => pt.pull <= horizonPoolA)
      .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${toXA(pt.pull).toFixed(2)} ${toY(pt.probAtLeastOneA).toFixed(2)}`)
      .join(' ');
  }, [curve, horizonPoolA]);

  const pathMaxOvr = useMemo(() => {
    if (curve.length === 0) return '';
    return curve
      .filter((pt) => pt.pull <= horizonMaxOvr)
      .map(
        (pt, i) =>
          `${i === 0 ? 'M' : 'L'} ${toXMaxOvr(pt.pull).toFixed(2)} ${toY(pt.probAtLeastOneMaxOvr).toFixed(2)}`
      )
      .join(' ');
  }, [curve, horizonMaxOvr]);

  const handleSvgMouseMoveA = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * svgW;
    const clampedX = Math.max(padL, Math.min(svgW - padR, relX));
    const pullFloat = 1 + ((clampedX - padL) / plotW) * Math.max(1, horizonPoolA - 1);
    setHoveredPullA(Math.round(pullFloat));
  };

  const handleSvgMouseMoveMaxOvr = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * svgW;
    const clampedX = Math.max(padL, Math.min(svgW - padR, relX));
    const pullFloat = 1 + ((clampedX - padL) / plotW) * Math.max(1, horizonMaxOvr - 1);
    setHoveredPullMaxOvr(Math.round(pullFloat));
  };

  // Compute pull counts needed to reach 50%, 80%, 90% probability for Pool A and Max OVR
  const getPullsForProb = (isA: boolean, targetProb: number) => {
    const pt = curve.find((p) => (isA ? p.probAtLeastOneA : p.probAtLeastOneMaxOvr) >= targetProb);
    if (pt) return pt.pull;
    return null;
  };

  const poolA50 = getPullsForProb(true, 0.5);
  const poolA80 = getPullsForProb(true, 0.8);
  const poolA90 = getPullsForProb(true, 0.9);

  const maxOvr50 = getPullsForProb(false, 0.5);
  const maxOvr80 = getPullsForProb(false, 0.8);
  const maxOvr90 = getPullsForProb(false, 0.9);

  // Analytical estimation for Max OVR pulls beyond curve horizon
  const estMaxOvrPulls = useMemo(() => {
    const maxTier = params.tiers.find((t) => t.offset === 0);
    const totalAPercent = params.tiers
      .filter((t) => t.pool === 'A')
      .reduce((s, t) => s + t.ratePercent, 0);
    const maxShare = maxTier && totalAPercent > 0 ? maxTier.ratePercent / totalAPercent : 0.1;
    const effRatePoolA =
      exactBudget.meanPoolAInK > 0 ? exactBudget.meanPoolAInK / exactBudget.budgetK : 0.023;
    const effRateMax = effRatePoolA * maxShare;
    if (effRateMax <= 0) return { est50: 305, est80: 700, est90: 1000 };
    return {
      est50: Math.ceil(Math.log(1 - 0.5) / Math.log(1 - effRateMax)),
      est80: Math.ceil(Math.log(1 - 0.8) / Math.log(1 - effRateMax)),
      est90: Math.ceil(Math.log(1 - 0.9) / Math.log(1 - effRateMax)),
    };
  }, [params.tiers, exactBudget.meanPoolAInK, exactBudget.budgetK]);

  return (
    <div className="space-y-6">
      {/* Header + run control */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-xl font-bold text-slate-100 sm:text-2xl">
            {t.title}
          </h1>
          <p className="mt-1 text-xs text-slate-400 tabular-nums sm:text-sm">
            {t.subtitle(
              params.budgetK.toLocaleString(locale),
              params.iterationsN.toLocaleString(locale)
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={onRerun}
          disabled={isRunning}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-[#161F30] px-3.5 py-2 text-xs font-semibold text-slate-100 transition-colors hover:border-amber-400/60 hover:bg-[#1D283E] disabled:opacity-60 whitespace-nowrap"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isRunning ? 'animate-spin' : ''}`} aria-hidden="true" />
          <span>{isRunning ? t.runningBtn : t.rerunBtn}</span>
        </button>
      </div>

      {/* Non-blocking progress bar */}
      {isRunning && (
        <div
          role="progressbar"
          aria-valuenow={Math.round(progress * 100)}
          aria-valuemin={0}
          aria-valuemax={100}
          className="rounded-xl border border-amber-500/30 bg-[#111827] p-4"
        >
          <div className="mb-2 flex items-center justify-between text-xs text-slate-300 tabular-nums">
            <span>{t.progressLabel}</span>
            <span className="font-mono font-semibold text-amber-400">
              {Math.round(progress * params.iterationsN).toLocaleString(locale)} /{' '}
              {params.iterationsN.toLocaleString(locale)} ({Math.round(progress * 100)}%)
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full bg-amber-500 transition-[width] duration-150"
              style={{ width: `${Math.round(progress * 100)}%` }}
            />
          </div>
        </div>
      )}

      {/* Actionable Budget Insights */}
      {summary ? (
        <>
          <section
            aria-label={t.kpiAria}
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-4"
          >
            <div className="rounded-xl border border-slate-800/90 bg-[#111827] p-5">
              <div className="text-xs font-semibold text-amber-400">
                {t.probPoolA}
              </div>
              <button
                type="button"
                onClick={() => onInspectFormula({ kind: 'mcSimProbA' })}
                className="mt-2 block cursor-pointer rounded-lg p-1 -m-1 text-left transition-colors hover:bg-slate-800/50"
              >
                <div className="font-mono text-3xl font-bold text-amber-300 tabular-nums underline decoration-dotted decoration-amber-400/50 underline-offset-4">
                  {(summary.probAtLeastOneAInK * 100).toFixed(2)}%
                </div>
              </button>
              <p className="mt-2 text-xs text-slate-400 tabular-nums">
                {t.withinPulls(summary.budgetK.toLocaleString(locale))}
              </p>
              <button
                type="button"
                onClick={() => onInspectFormula({ kind: 'mcExactProbA' })}
                className="mt-3 flex w-full cursor-pointer items-center justify-between border-t border-slate-800/80 pt-2.5 text-xs text-slate-400 tabular-nums transition-colors hover:text-slate-200"
              >
                <span>{t.exactTheoretical}</span>
                <span className="font-mono font-semibold text-slate-200 underline decoration-dotted decoration-slate-500/60 underline-offset-4">
                  {(exactBudget.probAtLeastOneAInK * 100).toFixed(2)}%
                </span>
              </button>
            </div>

            <div className="rounded-xl border border-slate-800/90 bg-[#111827] p-5">
              <div className="text-xs font-semibold text-teal-400">
                {t.probOvrX(params.maxOvr)}
              </div>
              <button
                type="button"
                onClick={() => onInspectFormula({ kind: 'mcSimProbMaxOvr' })}
                className="mt-2 block cursor-pointer rounded-lg p-1 -m-1 text-left transition-colors hover:bg-slate-800/50"
              >
                <div className="font-mono text-3xl font-bold text-slate-100 tabular-nums underline decoration-dotted decoration-slate-400/50 underline-offset-4">
                  {(summary.probAtLeastOneMaxOvrInK * 100).toFixed(2)}%
                </div>
              </button>
              <p className="mt-2 text-xs text-slate-400 tabular-nums">
                {t.withinPulls(summary.budgetK.toLocaleString(locale))}
              </p>
              <button
                type="button"
                onClick={() => onInspectFormula({ kind: 'mcExactProbMaxOvr' })}
                className="mt-3 flex w-full cursor-pointer items-center justify-between border-t border-slate-800/80 pt-2.5 text-xs text-slate-400 tabular-nums transition-colors hover:text-slate-200"
              >
                <span>{t.exactTheoretical}</span>
                <span className="font-mono font-semibold text-slate-200 underline decoration-dotted decoration-slate-500/60 underline-offset-4">
                  {(exactBudget.probAtLeastOneMaxOvrInK * 100).toFixed(2)}%
                </span>
              </button>
            </div>

            <div className="rounded-xl border border-slate-800/90 bg-[#111827] p-5">
              <div className="text-xs font-semibold text-indigo-400">
                {t.meanYieldTitle(summary.budgetK.toLocaleString(locale))}
              </div>
              <div className="mt-2 space-y-1 font-mono text-sm tabular-nums">
                <button
                  type="button"
                  onClick={() => onInspectFormula({ kind: 'mcSimMeanYield', pool: 'A' })}
                  className="flex w-full cursor-pointer items-center justify-between gap-2 rounded px-1 py-0.5 whitespace-nowrap transition-colors hover:bg-slate-800/50"
                >
                  <span className="text-amber-300">Pool A:</span>
                  <span className="font-bold text-slate-100 underline decoration-dotted decoration-slate-500/60 underline-offset-4">
                    {summary.meanPoolAInK.toFixed(2)} {t.cardsUnit}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onInspectFormula({ kind: 'mcSimMeanYield', pool: 'B' })}
                  className="flex w-full cursor-pointer items-center justify-between gap-2 rounded px-1 py-0.5 whitespace-nowrap transition-colors hover:bg-slate-800/50"
                >
                  <span className="text-indigo-300">Pool B:</span>
                  <span className="font-bold text-slate-100 underline decoration-dotted decoration-slate-500/60 underline-offset-4">
                    {summary.meanPoolBInK.toFixed(2)} {t.cardsUnit}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onInspectFormula({ kind: 'mcSimMeanYield', pool: 'C' })}
                  className="flex w-full cursor-pointer items-center justify-between gap-2 rounded px-1 py-0.5 whitespace-nowrap transition-colors hover:bg-slate-800/50"
                >
                  <span className="text-teal-300">Pool C:</span>
                  <span className="font-bold text-slate-100 underline decoration-dotted decoration-slate-500/60 underline-offset-4">
                    {summary.meanPoolCInK.toFixed(2)} {t.cardsUnit}
                  </span>
                </button>
              </div>
              <button
                type="button"
                onClick={() => onInspectFormula({ kind: 'mcExactMeanYield' })}
                className="mt-3 block w-full cursor-pointer border-t border-slate-800/80 pt-2.5 text-left text-xs text-slate-400 tabular-nums transition-colors hover:text-slate-200"
              >
                <div className="mb-1">{t.exactTheoretical}</div>
                <div className="grid grid-cols-3 gap-1 font-mono text-[11px] font-semibold text-slate-200 underline decoration-dotted decoration-slate-600 underline-offset-4 whitespace-nowrap">
                  <span>
                    A:{' '}
                    {exactBudget.meanPoolAInK < 10
                      ? exactBudget.meanPoolAInK.toFixed(3)
                      : exactBudget.meanPoolAInK.toFixed(2)}
                  </span>
                  <span>
                    B:{' '}
                    {exactBudget.meanPoolBInK === null
                      ? '—'
                      : exactBudget.meanPoolBInK < 10
                        ? exactBudget.meanPoolBInK.toFixed(3)
                        : exactBudget.meanPoolBInK.toFixed(2)}
                  </span>
                  <span>
                    C:{' '}
                    {exactBudget.meanPoolCInK === null
                      ? '—'
                      : exactBudget.meanPoolCInK < 10
                        ? exactBudget.meanPoolCInK.toFixed(3)
                        : exactBudget.meanPoolCInK.toFixed(2)}
                  </span>
                </div>
              </button>
            </div>

            <div className="rounded-xl border border-slate-800/90 bg-[#111827] p-5 2xl:p-4">
              <div className="text-xs font-semibold text-slate-300">
                {t.luckTitle(params.maxOvr)}
              </div>
              <p className="mt-1 text-[11px] text-slate-400">{t.luckSubtitle}</p>
              <div className="mt-2 space-y-1 text-xs 2xl:text-[11px] tabular-nums">
                <button
                  type="button"
                  onClick={() => onInspectFormula({ kind: 'mcPercentile', percentile: 'p10' })}
                  className="flex w-full cursor-pointer items-center justify-between gap-1.5 rounded px-1 py-0.5 whitespace-nowrap transition-colors hover:bg-slate-800/50"
                >
                  <span className="text-emerald-400">{t.percentileLabels.p10}</span>
                  <span className="shrink-0 font-mono font-semibold text-slate-100 underline decoration-dotted decoration-slate-600 underline-offset-4">
                    {summary.luckPercentilesMaxOvr.p10 > 0
                      ? `${summary.luckPercentilesMaxOvr.p10} ${t.pullsWord}`
                      : '—'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onInspectFormula({ kind: 'mcPercentile', percentile: 'p25' })}
                  className="flex w-full cursor-pointer items-center justify-between gap-1.5 rounded px-1 py-0.5 whitespace-nowrap transition-colors hover:bg-slate-800/50"
                >
                  <span className="text-teal-300">{t.percentileLabels.p25}</span>
                  <span className="shrink-0 font-mono font-semibold text-slate-100 underline decoration-dotted decoration-slate-600 underline-offset-4">
                    {summary.luckPercentilesMaxOvr.p25 > 0
                      ? `${summary.luckPercentilesMaxOvr.p25} ${t.pullsWord}`
                      : '—'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onInspectFormula({ kind: 'mcPercentile', percentile: 'p50' })}
                  className="flex w-full cursor-pointer items-center justify-between gap-1.5 rounded px-1 py-0.5 whitespace-nowrap transition-colors hover:bg-slate-800/50"
                >
                  <span className="text-slate-300">{t.percentileLabels.p50}</span>
                  <span className="shrink-0 font-mono font-semibold text-slate-100 underline decoration-dotted decoration-slate-600 underline-offset-4">
                    {summary.luckPercentilesMaxOvr.p50 > 0
                      ? `${summary.luckPercentilesMaxOvr.p50} ${t.pullsWord}`
                      : '—'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onInspectFormula({ kind: 'mcPercentile', percentile: 'p75' })}
                  className="flex w-full cursor-pointer items-center justify-between gap-1.5 rounded px-1 py-0.5 whitespace-nowrap transition-colors hover:bg-slate-800/50"
                >
                  <span className="text-amber-300">{t.percentileLabels.p75}</span>
                  <span className="shrink-0 font-mono font-semibold text-slate-100 underline decoration-dotted decoration-slate-600 underline-offset-4">
                    {summary.luckPercentilesMaxOvr.p75 > 0
                      ? `${summary.luckPercentilesMaxOvr.p75} ${t.pullsWord}`
                      : '—'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onInspectFormula({ kind: 'mcPercentile', percentile: 'p90' })}
                  className="flex w-full cursor-pointer items-center justify-between gap-1.5 rounded px-1 py-0.5 whitespace-nowrap transition-colors hover:bg-slate-800/50"
                >
                  <span className="text-rose-400">{t.percentileLabels.p90}</span>
                  <span className="shrink-0 font-mono font-semibold text-slate-100 underline decoration-dotted decoration-slate-600 underline-offset-4">
                    {summary.luckPercentilesMaxOvr.p90 > 0
                      ? `${summary.luckPercentilesMaxOvr.p90} ${t.pullsWord}`
                      : '—'}
                  </span>
                </button>
              </div>
            </div>
          </section>

          {/* Cumulative Success Curves - Separated into Pool A (140 pulls) and Max OVR (490 pulls) stacked vertically */}
          <div className="space-y-6">
            {/* Chart 1: Pool A */}
            <section className="rounded-xl border border-slate-800/90 bg-[#111827] p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-base font-semibold text-amber-300">
                    {t.curveTitlePoolA(horizonPoolA.toLocaleString(locale))}
                  </h2>
                  <p className="mt-1 text-xs text-slate-300 leading-relaxed max-w-3xl">
                    {t.curveSubtitle(params.pityA)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="inline-flex items-center gap-1 rounded bg-amber-500/10 px-2 py-1 text-amber-300 border border-amber-500/20 tabular-nums">
                    {lang === 'vi'
                      ? `Mốc 50% cơ hội: ~${poolA50} lượt quay`
                      : `50% Chance: ~${poolA50} draws`}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded bg-emerald-500/10 px-2 py-1 text-emerald-300 border border-emerald-500/20 tabular-nums font-semibold">
                    {lang === 'vi'
                      ? `Vùng an toàn (80%): ${poolA80} lượt (Bảo hiểm 100%)`
                      : `Safe Zone (80%): ${poolA80} draws (100% Guaranteed)`}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded bg-teal-500/10 px-2 py-1 text-teal-300 border border-teal-500/20 tabular-nums">
                    {lang === 'vi'
                      ? `Mốc 90% an tâm: ${poolA90} lượt (Đã trúng 100%)`
                      : `90% Confidence: ${poolA90} draws (100% Guaranteed)`}
                  </span>
                </div>
              </div>

              <div className="w-full overflow-x-auto">
                <svg
                  viewBox={`0 0 ${svgW} ${svgH}`}
                  className="h-auto w-full min-w-[560px] cursor-crosshair"
                  onMouseMove={handleSvgMouseMoveA}
                  onMouseLeave={() => setHoveredPullA(null)}
                  role="img"
                  aria-label={t.curveSvgAria}
                >
                  <rect x={padL} y={toY(0.5)} width={plotW} height={toY(0) - toY(0.5)} fill="rgba(244, 63, 94, 0.03)" />
                  <rect x={padL} y={toY(0.8)} width={plotW} height={toY(0.5) - toY(0.8)} fill="rgba(245, 158, 11, 0.04)" />
                  <rect x={padL} y={padT} width={plotW} height={toY(0.8) - padT} fill="rgba(16, 185, 129, 0.05)" />

                  {/* Axis labels */}
                  <text x={16} y={padT + plotH / 2} textAnchor="middle" fill="#94A3B8" fontSize="11" fontFamily="sans-serif" transform={`rotate(-90, 16, ${padT + plotH / 2})`}>
                    Xác suất tích lũy (%)
                  </text>
                  <text x={padL + plotW / 2} y={svgH - 4} textAnchor="middle" fill="#94A3B8" fontSize="11" fontFamily="sans-serif">
                    Số lượt quay (Ngân sách K)
                  </text>

                  {[0, 0.25, 0.5, 0.75, 0.8, 0.9, 1].map((tick) => {
                    const y = toY(tick);
                    const isKey = tick === 0.5 || tick === 0.8 || tick === 0.9 || tick === 1 || tick === 0;
                    return (
                      <g key={tick}>
                        <line
                          x1={padL}
                          x2={svgW - padR}
                          y1={y}
                          y2={y}
                          stroke={tick === 0.8 ? 'rgba(16, 185, 129, 0.45)' : tick === 0.5 ? 'rgba(245, 158, 11, 0.35)' : '#1E293B'}
                          strokeWidth={tick === 0.8 || tick === 0.5 ? '1.2' : '1'}
                          strokeDasharray={isKey && tick !== 0 && tick !== 1 ? '4 4' : tick === 0 ? undefined : '3 3'}
                        />
                        {isKey && (
                          <text x={padL - 8} y={y + 4} textAnchor="end" fill={tick === 0.8 ? '#34D399' : tick === 0.5 ? '#FBBF24' : '#94A3B8'} fontSize="11" fontFamily="JetBrains Mono, monospace" fontWeight={isKey ? '600' : '400'}>
                            {(tick * 100).toFixed(0)}%
                          </text>
                        )}
                      </g>
                    );
                  })}

                  {pityMilestonesA.map((m) => {
                    const x = toXA(m);
                    return (
                      <g key={m}>
                        <line x1={x} x2={x} y1={padT} y2={padT + plotH} stroke="rgba(245, 158, 11, 0.4)" strokeDasharray="4 4" />
                        <text x={x} y={svgH - 20} textAnchor="middle" fill="#FBBF24" fontSize="10" fontFamily="JetBrains Mono, monospace" fontWeight="600">
                          {m}
                        </text>
                      </g>
                    );
                  })}

                  {pathA && (
                    <path d={pathA} fill="none" stroke="#F59E0B" strokeWidth="2.6" strokeLinejoin="round" />
                  )}

                  {hoveredPointA && (
                    <g>
                      <line x1={toXA(hoveredPointA.pull)} x2={toXA(hoveredPointA.pull)} y1={padT} y2={padT + plotH} stroke="rgba(226, 232, 240, 0.35)" />
                      <circle cx={toXA(hoveredPointA.pull)} cy={toY(hoveredPointA.probAtLeastOneA)} r={5.5} fill="#F59E0B" stroke="#0A0E17" strokeWidth="1.5" />
                    </g>
                  )}
                </svg>
              </div>

              {/* Chart 1 Footer - Detailed explanation */}
              <div className="mt-2 text-center text-xs text-slate-300">
                {hoveredPointA ? (
                  lang === 'vi' ? (
                    <div className="flex flex-wrap items-center justify-center gap-1.5 leading-relaxed">
                      <span className="font-semibold text-amber-300 font-mono">
                        {hoveredPullA !== null
                          ? `🔍 Lượt #${hoveredPointA.pull}:`
                          : `📍 Ngân sách K = ${hoveredPointA.pull} lượt:`}
                      </span>
                      <span>Xác suất tích lũy có ≥ 1 thẻ Pool A là</span>
                      <span className="font-mono font-bold text-amber-300">
                        {(hoveredPointA.probAtLeastOneA * 100).toFixed(2)}%
                      </span>
                      {hoveredPointA.pull >= params.pityA ? (
                        <span className="text-emerald-400 font-semibold">
                          (Đã kích hoạt Bảo hiểm lượt {params.pityA} — chắc chắn 100% trúng thẻ!)
                        </span>
                      ) : (
                        <span className="text-slate-400">
                          (Khoảng {(hoveredPointA.probAtLeastOneA * 100).toFixed(1)}% người chơi đã nhận thẻ ở mốc này)
                        </span>
                      )}
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center justify-center gap-1.5 leading-relaxed">
                      <span className="font-semibold text-amber-300 font-mono">
                        {hoveredPullA !== null
                          ? `🔍 Draw #${hoveredPointA.pull}:`
                          : `📍 Budget K = ${hoveredPointA.pull} draws:`}
                      </span>
                      <span>Cumulative chance of ≥ 1 Pool A card is</span>
                      <span className="font-mono font-bold text-amber-300">
                        {(hoveredPointA.probAtLeastOneA * 100).toFixed(2)}%
                      </span>
                      {hoveredPointA.pull >= params.pityA ? (
                        <span className="text-emerald-400 font-semibold">
                          (Hard Guarantee active at draw {params.pityA} — 100% guaranteed!)
                        </span>
                      ) : (
                        <span className="text-slate-400">
                          (~{(hoveredPointA.probAtLeastOneA * 100).toFixed(1)}% of players pulled by this draw)
                        </span>
                      )}
                    </div>
                  )
                ) : (
                  t.curveHint
                )}
              </div>
            </section>

            {/* Chart 2: Max OVR */}
            <section className="rounded-xl border border-slate-800/90 bg-[#111827] p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-base font-semibold text-teal-300">
                    {t.curveTitleMaxOvr(params.maxOvr, horizonMaxOvr.toLocaleString(locale))}
                  </h2>
                  <p className="mt-1 text-xs text-slate-300 leading-relaxed max-w-3xl">
                    {t.curveSubtitleMaxOvr(params.pityA)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="inline-flex items-center gap-1 rounded bg-amber-500/10 px-2 py-1 text-amber-300 border border-amber-500/20 tabular-nums">
                    {lang === 'vi'
                      ? `Mốc 50% cơ hội: ~${maxOvr50 ?? estMaxOvrPulls.est50} lượt quay`
                      : `50% Chance: ~${maxOvr50 ?? estMaxOvrPulls.est50} draws`}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded bg-emerald-500/10 px-2 py-1 text-emerald-300 border border-emerald-500/20 tabular-nums font-semibold">
                    {lang === 'vi'
                      ? maxOvr80
                        ? `Vùng an toàn (80%): ~${maxOvr80} lượt quay`
                        : `Vùng an toàn (80%): Cần ~${estMaxOvrPulls.est80} lượt (> ${horizonMaxOvr} lượt)`
                      : maxOvr80
                        ? `Safe Zone (80%): ~${maxOvr80} draws`
                        : `Safe Zone (80%): Needs ~${estMaxOvrPulls.est80} draws (> ${horizonMaxOvr})`}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded bg-teal-500/10 px-2 py-1 text-teal-300 border border-teal-500/20 tabular-nums">
                    {lang === 'vi'
                      ? maxOvr90
                        ? `Mốc 90% an toàn cao: ~${maxOvr90} lượt quay`
                        : `Mốc 90% an toàn cao: Cần ~${estMaxOvrPulls.est90} lượt (> ${horizonMaxOvr} lượt)`
                      : maxOvr90
                        ? `90% Confidence: ~${maxOvr90} draws`
                        : `90% Confidence: Needs ~${estMaxOvrPulls.est90} draws (> ${horizonMaxOvr})`}
                  </span>
                </div>
              </div>

              <div className="w-full overflow-x-auto">
                <svg
                  viewBox={`0 0 ${svgW} ${svgH}`}
                  className="h-auto w-full min-w-[560px] cursor-crosshair"
                  onMouseMove={handleSvgMouseMoveMaxOvr}
                  onMouseLeave={() => setHoveredPullMaxOvr(null)}
                  role="img"
                  aria-label={t.curveSvgAria}
                >
                  <rect x={padL} y={toY(0.5)} width={plotW} height={toY(0) - toY(0.5)} fill="rgba(244, 63, 94, 0.03)" />
                  <rect x={padL} y={toY(0.8)} width={plotW} height={toY(0.5) - toY(0.8)} fill="rgba(245, 158, 11, 0.04)" />
                  <rect x={padL} y={padT} width={plotW} height={toY(0.8) - padT} fill="rgba(16, 185, 129, 0.05)" />

                  {/* Axis labels */}
                  <text x={16} y={padT + plotH / 2} textAnchor="middle" fill="#94A3B8" fontSize="11" fontFamily="sans-serif" transform={`rotate(-90, 16, ${padT + plotH / 2})`}>
                    Xác suất tích lũy (%)
                  </text>
                  <text x={padL + plotW / 2} y={svgH - 4} textAnchor="middle" fill="#94A3B8" fontSize="11" fontFamily="sans-serif">
                    Số lượt quay (Ngân sách K)
                  </text>

                  {[0, 0.25, 0.5, 0.75, 0.8, 0.9, 1].map((tick) => {
                    const y = toY(tick);
                    const isKey = tick === 0.5 || tick === 0.8 || tick === 0.9 || tick === 1 || tick === 0;
                    return (
                      <g key={tick}>
                        <line
                          x1={padL}
                          x2={svgW - padR}
                          y1={y}
                          y2={y}
                          stroke={tick === 0.8 ? 'rgba(16, 185, 129, 0.45)' : tick === 0.5 ? 'rgba(245, 158, 11, 0.35)' : '#1E293B'}
                          strokeWidth={tick === 0.8 || tick === 0.5 ? '1.2' : '1'}
                          strokeDasharray={isKey && tick !== 0 && tick !== 1 ? '4 4' : tick === 0 ? undefined : '3 3'}
                        />
                        {isKey && (
                          <text x={padL - 8} y={y + 4} textAnchor="end" fill={tick === 0.8 ? '#34D399' : tick === 0.5 ? '#FBBF24' : '#94A3B8'} fontSize="11" fontFamily="JetBrains Mono, monospace" fontWeight={isKey ? '600' : '400'}>
                            {(tick * 100).toFixed(0)}%
                          </text>
                        )}
                      </g>
                    );
                  })}

                  {pityMilestonesMaxOvr.map((m) => {
                    const x = toXMaxOvr(m);
                    return (
                      <g key={m}>
                        <line x1={x} x2={x} y1={padT} y2={padT + plotH} stroke="rgba(245, 158, 11, 0.4)" strokeDasharray="4 4" />
                        <text x={x} y={svgH - 20} textAnchor="middle" fill="#FBBF24" fontSize="10" fontFamily="JetBrains Mono, monospace" fontWeight="600">
                          {m}
                        </text>
                      </g>
                    );
                  })}

                  {pathMaxOvr && (
                    <path d={pathMaxOvr} fill="none" stroke="#2DD4BF" strokeWidth="2.6" strokeLinejoin="round" />
                  )}

                  {hoveredPointMaxOvr && (
                    <g>
                      <line x1={toXMaxOvr(hoveredPointMaxOvr.pull)} x2={toXMaxOvr(hoveredPointMaxOvr.pull)} y1={padT} y2={padT + plotH} stroke="rgba(226, 232, 240, 0.35)" />
                      <circle cx={toXMaxOvr(hoveredPointMaxOvr.pull)} cy={toY(hoveredPointMaxOvr.probAtLeastOneMaxOvr)} r={5.5} fill="#2DD4BF" stroke="#0A0E17" strokeWidth="1.5" />
                    </g>
                  )}
                </svg>
              </div>

              {/* Chart 2 Footer - Detailed explanation of hovered or selected pull */}
              <div className="mt-2 text-center text-xs text-slate-300">
                {hoveredPointMaxOvr ? (
                  lang === 'vi' ? (
                    <div className="flex flex-wrap items-center justify-center gap-1.5 leading-relaxed">
                      <span className="font-semibold text-teal-300 font-mono">
                        {hoveredPullMaxOvr !== null
                          ? `🔍 Lượt #${hoveredPointMaxOvr.pull}:`
                          : `📍 Ngân sách K = ${hoveredPointMaxOvr.pull} lượt:`}
                      </span>
                      <span>Xác suất tích lũy có ≥ 1 thẻ OVR {params.maxOvr} là</span>
                      <span className="font-mono font-bold text-teal-300">
                        {(hoveredPointMaxOvr.probAtLeastOneMaxOvr * 100).toFixed(2)}%
                      </span>
                      {hoveredPointMaxOvr.probAtLeastOneMaxOvr < 0.5 ? (
                        <span className="text-rose-400">
                          (Vùng mạo hiểm: Cứ 100 người quay {hoveredPointMaxOvr.pull} lượt thì chỉ ~{Math.round(hoveredPointMaxOvr.probAtLeastOneMaxOvr * 100)} người trúng, {100 - Math.round(hoveredPointMaxOvr.probAtLeastOneMaxOvr * 100)} người còn lại chưa ra thẻ)
                        </span>
                      ) : hoveredPointMaxOvr.probAtLeastOneMaxOvr < 0.8 ? (
                        <span className="text-amber-300">
                          (Vùng cân nhắc: Đã vượt mốc 50/50, hơn một nửa số người chơi (~{Math.round(hoveredPointMaxOvr.probAtLeastOneMaxOvr * 100)}%) đã mở được thẻ)
                        </span>
                      ) : (
                        <span className="text-emerald-400 font-semibold">
                          (Vùng an toàn: Hầu hết người chơi (~{Math.round(hoveredPointMaxOvr.probAtLeastOneMaxOvr * 100)}%) đã sở hữu thẻ ở mốc này)
                        </span>
                      )}
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center justify-center gap-1.5 leading-relaxed">
                      <span className="font-semibold text-teal-300 font-mono">
                        {hoveredPullMaxOvr !== null
                          ? `🔍 Draw #${hoveredPointMaxOvr.pull}:`
                          : `📍 Budget K = ${hoveredPointMaxOvr.pull} draws:`}
                      </span>
                      <span>Cumulative chance of ≥ 1 OVR {params.maxOvr} card is</span>
                      <span className="font-mono font-bold text-teal-300">
                        {(hoveredPointMaxOvr.probAtLeastOneMaxOvr * 100).toFixed(2)}%
                      </span>
                      {hoveredPointMaxOvr.probAtLeastOneMaxOvr < 0.5 ? (
                        <span className="text-rose-400">
                          (Risk Zone: Out of 100 players drawing {hoveredPointMaxOvr.pull} times, only ~{Math.round(hoveredPointMaxOvr.probAtLeastOneMaxOvr * 100)} hit, while {100 - Math.round(hoveredPointMaxOvr.probAtLeastOneMaxOvr * 100)} miss)
                        </span>
                      ) : hoveredPointMaxOvr.probAtLeastOneMaxOvr < 0.8 ? (
                        <span className="text-amber-300">
                          (Consideration Zone: Passed 50/50 mark, more than half (~{Math.round(hoveredPointMaxOvr.probAtLeastOneMaxOvr * 100)}%) pulled)
                        </span>
                      ) : (
                        <span className="text-emerald-400 font-semibold">
                          (Safe Zone: Most players (~{Math.round(hoveredPointMaxOvr.probAtLeastOneMaxOvr * 100)}%) own the card by this draw)
                        </span>
                      )}
                    </div>
                  )
                ) : (
                  t.curveHint
                )}
              </div>
            </section>
          </div>
        </>
      ) : (
        <div className="rounded-xl border border-slate-800 bg-[#111827] p-8 text-center text-slate-400">
          {t.initializing}
        </div>
      )}
    </div>
  );
};
