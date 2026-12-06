import React, { useState } from 'react';
import type { FormulaTarget } from '../engine/formulaExplanations';
import type { MarkovOvrResult, MarkovSolution, PoolId, SimulatorParams } from '../engine/types';
import { TRANSLATIONS, type Language } from '../i18n/translations';

interface MarkovAnalyticsTabProps {
  params: SimulatorParams;
  solution: MarkovSolution;
  lang: Language;
  onInspectFormula: (target: FormulaTarget) => void;
}

const POOL_COLORS: Record<PoolId, { text: string; bar: string; baseBar: string; label: string }> = {
  A: {
    text: 'text-amber-400',
    bar: '#F59E0B',
    baseBar: 'rgba(245, 158, 11, 0.32)',
    label: 'Pool A',
  },
  B: {
    text: 'text-indigo-400',
    bar: '#818CF8',
    baseBar: 'rgba(129, 140, 248, 0.32)',
    label: 'Pool B',
  },
  C: {
    text: 'text-teal-400',
    bar: '#2DD4BF',
    baseBar: 'rgba(45, 212, 191, 0.30)',
    label: 'Pool C',
  },
};

export const MarkovAnalyticsTab: React.FC<MarkovAnalyticsTabProps> = ({
  params,
  solution,
  lang,
  onInspectFormula,
}) => {
  const t = TRANSLATIONS[lang].markov;
  const locale = lang === 'vi' ? 'vi-VN' : 'en-US';
  const [chartScope, setChartScope] = useState<'all' | 'ab'>('all');
  const [hoveredOvr, setHoveredOvr] = useState<MarkovOvrResult | null>(null);

  const maxOvrEntry = solution.ovrResults.find((r) => r.offset === 0);
  const chartItems =
    chartScope === 'ab'
      ? solution.ovrResults.filter((r) => r.pool === 'A' || r.pool === 'B')
      : solution.ovrResults;

  const maxChartRate = Math.max(
    0.001,
    ...chartItems.map((r) => Math.max(r.baseRate, r.consolidatedRate))
  );

  // SVG chart dimensions
  const svgW = 780;
  const svgH = 290;
  const padL = 50;
  const padR = 20;
  const padT = 20;
  const padB = 42;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;
  const groupW = plotW / Math.max(1, chartItems.length);
  const barW = Math.min(22, Math.max(10, groupW * 0.32));

  const formatExpected = (val: number | null) => {
    if (val === null || !Number.isFinite(val)) return '∞';
    return val >= 100
      ? `~${val.toFixed(1)} ${t.pullsUnit}`
      : `~${val.toFixed(2)} ${t.pullsUnit}`;
  };

  return (
    <div className="space-y-6">
      {/* Header strip */}
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h1 className="font-display text-xl font-bold text-slate-100 sm:text-2xl">
            {t.title}
          </h1>
          <p className="mt-1 text-xs text-slate-400 tabular-nums sm:text-sm">
            {t.subtitleStates(
              solution.stateCount.toLocaleString(locale),
              solution.iterationsToConverge.toLocaleString(locale)
            )}
          </p>
        </div>
      </div>

      {/* KPI Cards */}
      <section aria-label={t.kpiSectionAria} className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {/* Pool A KPI */}
        <div className="rounded-xl border border-slate-800/90 bg-[#111827] p-5">
          <div className="text-xs font-semibold text-amber-400">
            {t.poolAGuarantee(params.pityA)}
          </div>
          <div className="mt-3 flex items-baseline justify-between gap-2">
            <button
              type="button"
              onClick={() => onInspectFormula({ kind: 'markovPoolConsolidated', pool: 'A' })}
              className="cursor-pointer rounded-lg p-1 -m-1 text-left transition-colors hover:bg-slate-800/50"
            >
              <div className="text-xs text-slate-400">{t.consolidatedRate}</div>
              <div className="mt-0.5 font-mono text-3xl font-bold text-amber-300 tabular-nums underline decoration-dotted decoration-amber-400/50 underline-offset-4">
                {(solution.poolARate * 100).toFixed(2)}%
              </div>
            </button>
            <button
              type="button"
              onClick={() => onInspectFormula({ kind: 'markovPoolBase', pool: 'A' })}
              className="cursor-pointer rounded-lg p-1 -m-1 text-right transition-colors hover:bg-slate-800/50"
            >
              <div className="text-xs text-slate-400">{t.baseRate}</div>
              <div className="mt-0.5 font-mono text-base font-semibold text-slate-300 tabular-nums underline decoration-dotted decoration-slate-500/60 underline-offset-4">
                {(solution.poolABaseRate * 100).toFixed(2)}%
              </div>
            </button>
          </div>
          <button
            type="button"
            onClick={() => onInspectFormula({ kind: 'markovPoolExpected', pool: 'A' })}
            className="mt-3 flex w-full cursor-pointer items-center justify-between rounded-b-lg border-t border-slate-800/80 pt-3 text-xs text-slate-400 tabular-nums transition-colors hover:text-slate-200"
          >
            <span>{t.expectedPullsLabel}</span>
            <span className="font-mono font-semibold text-slate-200 underline decoration-dotted decoration-slate-500/60 underline-offset-4">
              {formatExpected(solution.expectedPullsA)} {t.perCardUnit}
            </span>
          </button>
        </div>

        {/* Pool B KPI */}
        <div className="rounded-xl border border-slate-800/90 bg-[#111827] p-5">
          <div className="text-xs font-semibold text-indigo-400">
            {t.poolBGuarantee(params.pityB)}
          </div>
          <div className="mt-3 flex items-baseline justify-between gap-2">
            <button
              type="button"
              onClick={() => onInspectFormula({ kind: 'markovPoolConsolidated', pool: 'B' })}
              className="cursor-pointer rounded-lg p-1 -m-1 text-left transition-colors hover:bg-slate-800/50"
            >
              <div className="text-xs text-slate-400">{t.consolidatedRate}</div>
              <div className="mt-0.5 font-mono text-3xl font-bold text-indigo-300 tabular-nums underline decoration-dotted decoration-indigo-400/50 underline-offset-4">
                {(solution.poolBRate * 100).toFixed(2)}%
              </div>
            </button>
            <button
              type="button"
              onClick={() => onInspectFormula({ kind: 'markovPoolBase', pool: 'B' })}
              className="cursor-pointer rounded-lg p-1 -m-1 text-right transition-colors hover:bg-slate-800/50"
            >
              <div className="text-xs text-slate-400">{t.baseRate}</div>
              <div className="mt-0.5 font-mono text-base font-semibold text-slate-300 tabular-nums underline decoration-dotted decoration-slate-500/60 underline-offset-4">
                {(solution.poolBBaseRate * 100).toFixed(2)}%
              </div>
            </button>
          </div>
          <button
            type="button"
            onClick={() => onInspectFormula({ kind: 'markovPoolExpected', pool: 'B' })}
            className="mt-3 flex w-full cursor-pointer items-center justify-between rounded-b-lg border-t border-slate-800/80 pt-3 text-xs text-slate-400 tabular-nums transition-colors hover:text-slate-200"
          >
            <span>{t.expectedPullsLabel}</span>
            <span className="font-mono font-semibold text-slate-200 underline decoration-dotted decoration-slate-500/60 underline-offset-4">
              {formatExpected(solution.expectedPullsB)} {t.perCardUnit}
            </span>
          </button>
        </div>

        {/* Max OVR KPI */}
        <div className="rounded-xl border border-slate-800/90 bg-[#111827] p-5">
          <div className="text-xs font-semibold text-[#FF7F7F]">
            {t.maxOvrTitle(params.maxOvr)}
          </div>
          <div className="mt-3 flex items-baseline justify-between gap-2">
            <button
              type="button"
              onClick={() => onInspectFormula({ kind: 'markovMaxOvrConsolidated' })}
              className="cursor-pointer rounded-lg p-1 -m-1 text-left transition-colors hover:bg-slate-800/50"
            >
              <div className="text-xs text-slate-400">{t.consolidatedRate}</div>
              <div className="mt-0.5 font-mono text-3xl font-bold text-[#FF7F7F] tabular-nums underline decoration-dotted decoration-[#FF7F7F]/50 underline-offset-4">
                {((maxOvrEntry?.consolidatedRate ?? 0) * 100).toFixed(2)}%
              </div>
            </button>
            <button
              type="button"
              onClick={() => onInspectFormula({ kind: 'markovMaxOvrBase' })}
              className="cursor-pointer rounded-lg p-1 -m-1 text-right transition-colors hover:bg-slate-800/50"
            >
              <div className="text-xs text-slate-400">{t.baseRate}</div>
              <div className="mt-0.5 font-mono text-base font-semibold text-slate-300 tabular-nums underline decoration-dotted decoration-slate-500/60 underline-offset-4">
                {((maxOvrEntry?.baseRate ?? 0) * 100).toFixed(2)}%
              </div>
            </button>
          </div>
          <button
            type="button"
            onClick={() => onInspectFormula({ kind: 'markovMaxOvrExpected' })}
            className="mt-3 flex w-full cursor-pointer items-center justify-between rounded-b-lg border-t border-slate-800/80 pt-3 text-xs text-slate-400 tabular-nums transition-colors hover:text-slate-200"
          >
            <span>{t.expectedPullsLabel}</span>
            <span className="font-mono font-semibold text-slate-200 underline decoration-dotted decoration-slate-500/60 underline-offset-4">
              {formatExpected(maxOvrEntry?.expectedPulls ?? null)} {t.perCardUnit}
            </span>
          </button>
        </div>
      </section>

      {/* Comparison Bar Chart */}
      <section className="rounded-xl border border-slate-800/90 bg-[#111827] p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-100">
              {t.chartTitle}
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              {t.chartSubtitle}
            </p>
          </div>

          <div
            role="group"
            aria-label={t.chartScopeAria}
            className="flex items-center gap-1 rounded-lg border border-slate-800 bg-[#0B111E] p-1"
          >
            <button
              type="button"
              onClick={() => setChartScope('all')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                chartScope === 'all'
                  ? 'bg-[#1D283E] text-slate-100'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {t.scopeAll}
            </button>
            <button
              type="button"
              onClick={() => setChartScope('ab')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                chartScope === 'ab'
                  ? 'bg-[#1D283E] text-amber-400'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {t.scopeAB}
            </button>
          </div>
        </div>

        {/* Tooltip readout bar (always stable height, zero layout jump) */}
        <div className="mb-2 flex min-h-[28px] items-center justify-between rounded-lg bg-[#0B111E] px-3 py-1.5 text-xs text-slate-300 tabular-nums">
          {hoveredOvr ? (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span className={`font-mono font-semibold ${POOL_COLORS[hoveredOvr.pool].text}`}>
                OVR {hoveredOvr.ovr} ({POOL_COLORS[hoveredOvr.pool].label})
              </span>
              <span>
                {t.tooltipBase}{' '}
                <strong className="font-mono text-slate-100">
                  {(hoveredOvr.baseRate * 100).toFixed(3)}%
                </strong>
              </span>
              <span>
                {t.tooltipConsolidated}{' '}
                <strong className="font-mono text-slate-100">
                  {(hoveredOvr.consolidatedRate * 100).toFixed(3)}%
                </strong>
              </span>
              <span>
                {t.tooltipExpected}{' '}
                <strong className="font-mono text-slate-100">
                  {formatExpected(hoveredOvr.expectedPulls)}
                </strong>
              </span>
            </div>
          ) : (
            <span className="text-slate-500">
              {t.tooltipHint}
            </span>
          )}
        </div>

        <div className="w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${svgW} ${svgH}`}
            className="h-auto w-full min-w-[560px]"
            role="img"
            aria-label={t.chartSvgAria}
          >
            {/* Horizontal grid lines */}
            {[0, 0.25, 0.5, 0.75, 1].map((tick) => {
              const y = padT + plotH * (1 - tick);
              const valPct = maxChartRate * tick * 100;
              return (
                <g key={tick}>
                  <line
                    x1={padL}
                    x2={svgW - padR}
                    y1={y}
                    y2={y}
                    stroke="#1E293B"
                    strokeDasharray={tick === 0 ? undefined : '3 3'}
                  />
                  <text
                    x={padL - 8}
                    y={y + 4}
                    textAnchor="end"
                    fill="#94A3B8"
                    fontSize="11"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {valPct.toFixed(1)}%
                  </text>
                </g>
              );
            })}

            {/* Bars */}
            {chartItems.map((item, idx) => {
              const cx = padL + idx * groupW + groupW / 2;
              const baseH = (item.baseRate / maxChartRate) * plotH;
              const consH = (item.consolidatedRate / maxChartRate) * plotH;
              const colors = POOL_COLORS[item.pool];
              const isHovered = hoveredOvr?.ovr === item.ovr;

              return (
                <g
                  key={item.ovr}
                  role="button"
                  tabIndex={0}
                  aria-label={`OVR ${item.ovr}`}
                  onMouseEnter={() => setHoveredOvr(item)}
                  onMouseLeave={() => setHoveredOvr(null)}
                  onClick={() =>
                    onInspectFormula({
                      kind: 'markovOvrMetric',
                      ovr: item.ovr,
                      metric: 'consolidatedRate',
                    })
                  }
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onInspectFormula({
                        kind: 'markovOvrMetric',
                        ovr: item.ovr,
                        metric: 'consolidatedRate',
                      });
                    }
                  }}
                  className="cursor-pointer focus:outline-none"
                >
                  {/* Hover column highlight */}
                  <rect
                    x={padL + idx * groupW + 2}
                    y={padT}
                    width={Math.max(4, groupW - 4)}
                    height={plotH}
                    fill={isHovered ? 'rgba(148, 163, 184, 0.08)' : 'transparent'}
                    rx={4}
                  />

                  {/* Base rate bar */}
                  <rect
                    x={cx - barW - 1.5}
                    y={padT + plotH - baseH}
                    width={barW}
                    height={Math.max(1.5, baseH)}
                    fill={colors.baseBar}
                    rx={3}
                  />

                  {/* Consolidated rate bar */}
                  <rect
                    x={cx + 1.5}
                    y={padT + plotH - consH}
                    width={barW}
                    height={Math.max(1.5, consH)}
                    fill={colors.bar}
                    rx={3}
                  />

                  {/* X-axis label */}
                  <text
                    x={cx}
                    y={svgH - 16}
                    textAnchor="middle"
                    fill={isHovered ? '#F8FAFC' : '#CBD5E1'}
                    fontSize="11"
                    fontWeight={isHovered ? '700' : '500'}
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {item.ovr}
                  </text>
                  <text
                    x={cx}
                    y={svgH - 4}
                    textAnchor="middle"
                    fill="#64748B"
                    fontSize="9.5"
                  >
                    {item.pool}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </section>

      {/* Detailed Comparison Table */}
      <section className="rounded-xl border border-slate-800/90 bg-[#111827] overflow-hidden">
        <div className="border-b border-slate-800/80 px-5 py-4">
          <h2 className="font-display text-base font-semibold text-slate-100">
            {t.tableTitle(params.maxOvr, params.maxOvr - 10)}
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-800 bg-[#0D1320] text-xs font-semibold text-slate-400">
                <th className="px-4 py-3">{t.tableHeaders.tier}</th>
                <th className="px-4 py-3">{t.tableHeaders.pool}</th>
                <th className="px-4 py-3 text-right">{t.tableHeaders.baseRate}</th>
                <th className="px-4 py-3 text-right">{t.tableHeaders.internalShare}</th>
                <th className="px-4 py-3 text-right">{t.tableHeaders.consolidatedRate}</th>
                <th className="px-4 py-3 text-right">{t.tableHeaders.pityImpact}</th>
                <th className="px-4 py-3 text-right">{t.tableHeaders.expectedPulls}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 tabular-nums">
              {solution.ovrResults.map((row) => {
                const colors = POOL_COLORS[row.pool];
                const diffPct = (row.consolidatedRate - row.baseRate) * 100;
                const relBoost =
                  row.baseRate > 0 ? ((row.consolidatedRate - row.baseRate) / row.baseRate) * 100 : 0;

                return (
                  <tr
                    key={row.ovr}
                    className="transition-colors hover:bg-slate-800/35"
                  >
                    <td className="px-4 py-2.5 font-mono font-semibold text-slate-100">
                      OVR {row.ovr}
                    </td>
                    <td className={`px-4 py-2.5 font-semibold ${colors.text}`}>
                      {colors.label}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-slate-300">
                      <button
                        type="button"
                        onClick={() =>
                          onInspectFormula({
                            kind: 'markovOvrMetric',
                            ovr: row.ovr,
                            metric: 'baseRate',
                          })
                        }
                        className="cursor-pointer rounded px-1 py-0.5 underline decoration-dotted decoration-slate-600 underline-offset-4 transition-colors hover:bg-slate-800/70 hover:text-slate-100"
                      >
                        {(row.baseRate * 100).toFixed(3)}%
                      </button>
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-slate-400">
                      <button
                        type="button"
                        onClick={() =>
                          onInspectFormula({
                            kind: 'markovOvrMetric',
                            ovr: row.ovr,
                            metric: 'internalShare',
                          })
                        }
                        className="cursor-pointer rounded px-1 py-0.5 underline decoration-dotted decoration-slate-600 underline-offset-4 transition-colors hover:bg-slate-800/70 hover:text-slate-200"
                      >
                        {(row.internalShare * 100).toFixed(2)}%
                      </button>
                    </td>
                    <td className={`px-4 py-2.5 text-right font-mono font-semibold ${colors.text}`}>
                      <button
                        type="button"
                        onClick={() =>
                          onInspectFormula({
                            kind: 'markovOvrMetric',
                            ovr: row.ovr,
                            metric: 'consolidatedRate',
                          })
                        }
                        className="cursor-pointer rounded px-1 py-0.5 underline decoration-dotted decoration-current/50 underline-offset-4 transition-colors hover:bg-slate-800/70"
                      >
                        {(row.consolidatedRate * 100).toFixed(3)}%
                      </button>
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-xs">
                      <button
                        type="button"
                        onClick={() =>
                          onInspectFormula({
                            kind: 'markovOvrMetric',
                            ovr: row.ovr,
                            metric: 'pityImpact',
                          })
                        }
                        className="cursor-pointer rounded px-1 py-0.5 underline decoration-dotted decoration-slate-600 underline-offset-4 transition-colors hover:bg-slate-800/70"
                      >
                        <span className={diffPct >= 0 ? 'text-emerald-400' : 'text-slate-400'}>
                          {diffPct >= 0 ? '+' : ''}
                          {diffPct.toFixed(3)}% ({relBoost >= 0 ? '+' : ''}
                          {relBoost.toFixed(1)}%)
                        </span>
                      </button>
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-slate-200">
                      <button
                        type="button"
                        onClick={() =>
                          onInspectFormula({
                            kind: 'markovOvrMetric',
                            ovr: row.ovr,
                            metric: 'expectedPulls',
                          })
                        }
                        className="cursor-pointer rounded px-1 py-0.5 underline decoration-dotted decoration-slate-600 underline-offset-4 transition-colors hover:bg-slate-800/70 hover:text-white"
                      >
                        {formatExpected(row.expectedPulls)}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
