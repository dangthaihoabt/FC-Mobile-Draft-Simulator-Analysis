import React, { useMemo } from 'react';
import { RotateCcw, Zap } from 'lucide-react';
import type { FormulaTarget } from '../engine/formulaExplanations';
import type { PityTriggerType, PoolId, PullRecord, SimulatorParams } from '../engine/types';
import { TRANSLATIONS, type Language } from '../i18n/translations';

interface LiveDraftTabProps {
  params: SimulatorParams;
  pityA: number;
  pityB: number;
  history: PullRecord[];
  lang: Language;
  onPull: (count: number) => void;
  onResetSession: () => void;
  onInspectFormula: (target: FormulaTarget) => void;
}

const TRIGGER_LABELS: Record<
  PityTriggerType,
  { vi: string; en: string; className: string }
> = {
  HARD_PITY_A: {
    vi: '[BẢO HIỂM A]',
    en: '[HARD PITY A]',
    className: 'text-amber-300 bg-amber-500/15 border-amber-500/40',
  },
  PITY_B_OVERRIDE_A: {
    vi: '[BẢO HIỂM B -> ƯU TIÊN POOL A]',
    en: '[PITY B -> POOL A OVERRIDE]',
    className: 'text-amber-200 bg-amber-500/15 border-amber-400/40',
  },
  PITY_B_GUARANTEE: {
    vi: '[BẢO HIỂM B]',
    en: '[PITY B]',
    className: 'text-indigo-300 bg-indigo-500/15 border-indigo-500/40',
  },
  NORMAL: {
    vi: 'Thường',
    en: 'Normal',
    className: 'text-slate-400 bg-slate-800/60 border-slate-700/60',
  },
};

const POOL_BADGE: Record<PoolId, string> = {
  A: 'text-amber-300 font-bold',
  B: 'text-indigo-300 font-semibold',
  C: 'text-teal-300 font-medium',
};

export const LiveDraftTab: React.FC<LiveDraftTabProps> = ({
  params,
  pityA,
  pityB,
  history,
  lang,
  onPull,
  onResetSession,
  onInspectFormula,
}) => {
  const t = TRANSLATIONS[lang].liveDraft;
  const totalPulls = history.length;

  const pctA = Math.min(100, (pityA / Math.max(1, params.pityA)) * 100);
  const pctB = Math.min(100, (pityB / Math.max(1, params.pityB)) * 100);

  const nearPityA = pityA >= Math.max(1, params.pityA - 5);
  const nextIsHardPityA = pityA + 1 >= params.pityA;
  const nearPityB = pityB >= Math.max(1, params.pityB - 2);
  const nextIsPityB = !nextIsHardPityA && pityB + 1 >= params.pityB;

  const inventory = useMemo(() => {
    const counts = new Map<number, { pool: PoolId; count: number }>();
    for (let offset = 0; offset <= 10; offset++) {
      const ovr = params.maxOvr - offset;
      const pool: PoolId = offset <= 2 ? 'A' : offset <= 5 ? 'B' : 'C';
      counts.set(ovr, { pool, count: 0 });
    }
    for (const rec of history) {
      const existing = counts.get(rec.ovr);
      if (existing) {
        existing.count += 1;
      } else {
        counts.set(rec.ovr, { pool: rec.pool, count: 1 });
      }
    }
    return Array.from(counts.entries()).sort((x, y) => y[0] - x[0]);
  }, [history, params.maxOvr]);

  return (
    <div className="space-y-6">
      {/* Header + Action Buttons */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-xl font-bold text-slate-100 sm:text-2xl">
            {t.title}
          </h1>
          <p className="mt-1 text-xs text-slate-400 tabular-nums sm:text-sm">
            {t.totalPullsLabel}{' '}
            <span className="font-mono font-semibold text-slate-100">{totalPulls}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onPull(1)}
            className="rounded-lg border border-slate-700 bg-[#161F30] px-4 py-2 text-xs font-semibold text-slate-100 transition-colors hover:border-amber-400/60 hover:bg-[#1D283E] whitespace-nowrap sm:text-sm"
          >
            {t.pull1x}
          </button>

          <button
            type="button"
            onClick={() => onPull(10)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-400 whitespace-nowrap sm:text-sm"
          >
            <Zap className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            <span>{t.pull10x}</span>
          </button>

          <button
            type="button"
            onClick={onResetSession}
            disabled={totalPulls === 0 && pityA === 0 && pityB === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-[#111827] px-3.5 py-2 text-xs font-medium text-slate-300 transition-colors hover:border-slate-600 hover:text-slate-100 disabled:opacity-40 whitespace-nowrap sm:text-sm"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.resetSession}</span>
          </button>
        </div>
      </div>

      {/* Real-time Pity Progress Bars */}
      <section aria-label={t.pitySectionAria} className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {/* Pool A Pity */}
        <div
          className={`rounded-xl border bg-[#111827] p-5 transition-shadow ${
            nearPityA
              ? 'border-amber-500/60 shadow-[0_0_24px_rgba(245,158,11,0.16)]'
              : 'border-slate-800/90'
          }`}
        >
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-sm font-semibold text-amber-400">{t.poolAPityTitle}</span>
            <button
              type="button"
              onClick={() =>
                onInspectFormula({ kind: 'livePity', pool: 'A', currentPity: pityA })
              }
              className="cursor-pointer rounded px-1.5 py-0.5 font-mono text-lg font-bold text-slate-100 tabular-nums underline decoration-dotted decoration-slate-500/70 underline-offset-4 transition-colors hover:bg-slate-800/60"
            >
              {pityA} / {params.pityA}
            </button>
          </div>

          <div
            role="progressbar"
            aria-label={t.poolAPityTitle}
            aria-valuenow={pityA}
            aria-valuemin={0}
            aria-valuemax={params.pityA}
            className="mt-3 h-3 w-full overflow-hidden rounded-full bg-[#0B111E] border border-slate-800"
          >
            <div
              className={`h-full transition-[width] duration-300 ease-out ${
                nearPityA ? 'bg-amber-400' : 'bg-amber-500'
              }`}
              style={{ width: `${pctA}%` }}
            />
          </div>

          <p className="mt-2.5 text-xs text-slate-400">
            {nextIsHardPityA
              ? t.nextHardPityA
              : t.remainingPityA(Math.max(0, params.pityA - pityA))}
          </p>
        </div>

        {/* Pool B Pity */}
        <div
          className={`rounded-xl border bg-[#111827] p-5 transition-shadow ${
            nearPityB
              ? 'border-indigo-400/60 shadow-[0_0_24px_rgba(129,140,248,0.16)]'
              : 'border-slate-800/90'
          }`}
        >
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-sm font-semibold text-indigo-400">{t.poolBPityTitle}</span>
            <button
              type="button"
              onClick={() =>
                onInspectFormula({ kind: 'livePity', pool: 'B', currentPity: pityB })
              }
              className="cursor-pointer rounded px-1.5 py-0.5 font-mono text-lg font-bold text-slate-100 tabular-nums underline decoration-dotted decoration-slate-500/70 underline-offset-4 transition-colors hover:bg-slate-800/60"
            >
              {pityB} / {params.pityB}
            </button>
          </div>

          <div
            role="progressbar"
            aria-label={t.poolBPityTitle}
            aria-valuenow={pityB}
            aria-valuemin={0}
            aria-valuemax={params.pityB}
            className="mt-3 h-3 w-full overflow-hidden rounded-full bg-[#0B111E] border border-slate-800"
          >
            <div
              className={`h-full transition-[width] duration-300 ease-out ${
                nearPityB ? 'bg-indigo-400' : 'bg-indigo-500'
              }`}
              style={{ width: `${pctB}%` }}
            />
          </div>

          <p className="mt-2.5 text-xs text-slate-400">
            {nextIsHardPityA
              ? t.hardPityAPriority
              : nextIsPityB
                ? t.nextPityB
                : t.remainingPityB(Math.max(0, params.pityB - pityB))}
          </p>
        </div>
      </section>

      {/* Inventory & Pull History */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Inventory by OVR */}
        <section className="rounded-xl border border-slate-800/90 bg-[#111827] xl:col-span-4 overflow-hidden">
          <div className="border-b border-slate-800/80 px-5 py-4">
            <h2 className="font-display text-base font-semibold text-slate-100">
              {t.inventoryTitle}
            </h2>
          </div>

          <div className="divide-y divide-slate-800/70 tabular-nums">
            {inventory.map(([ovr, info]) => {
              const share = totalPulls > 0 ? (info.count / totalPulls) * 100 : 0;
              return (
                <button
                  key={ovr}
                  type="button"
                  onClick={() =>
                    onInspectFormula({
                      kind: 'liveInventory',
                      ovr,
                      pool: info.pool,
                      count: info.count,
                      totalPulls,
                    })
                  }
                  className="flex w-full cursor-pointer items-center justify-between px-5 py-2.5 text-left text-xs transition-colors hover:bg-slate-800/45 sm:text-sm"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono font-semibold text-slate-100">OVR {ovr}</span>
                    <span className={`text-xs ${POOL_BADGE[info.pool]}`}>Pool {info.pool}</span>
                  </div>
                  <div className="flex items-baseline gap-3 font-mono">
                    <span className="text-xs text-slate-500 underline decoration-dotted decoration-slate-600 underline-offset-4">
                      {share.toFixed(1)}%
                    </span>
                    <span className="min-w-[2.25rem] text-right font-bold text-slate-100">
                      {info.count}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Pull History Log */}
        <section className="rounded-xl border border-slate-800/90 bg-[#111827] xl:col-span-8 overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-800/80 px-5 py-4">
            <h2 className="font-display text-base font-semibold text-slate-100">
              {t.historyTitle}
            </h2>
            <span className="text-xs text-slate-400 tabular-nums">
              {t.showingLatest(Math.min(history.length, 200))}
            </span>
          </div>

          {history.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <p className="text-sm font-medium text-slate-300">
                {t.emptyTitle}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {t.emptyHint}
              </p>
            </div>
          ) : (
            <div className="max-h-[460px] overflow-auto">
              <table className="w-full border-collapse text-left text-xs sm:text-sm">
                <thead className="sticky top-0 bg-[#0D1320] text-xs font-semibold text-slate-400">
                  <tr className="border-b border-slate-800">
                    <th className="px-4 py-3">{t.tableHeaders.pullNumber}</th>
                    <th className="px-4 py-3">{t.tableHeaders.pityBefore}</th>
                    <th className="px-4 py-3">{t.tableHeaders.triggerState}</th>
                    <th className="px-4 py-3">{t.tableHeaders.pool}</th>
                    <th className="px-4 py-3 text-right">{t.tableHeaders.ovrResult}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70 tabular-nums">
                  {history.slice(0, 200).map((rec) => {
                    const trig = TRIGGER_LABELS[rec.trigger];
                    const trigLabel =
                      rec.trigger === 'NORMAL'
                        ? t.normalTrigger
                        : lang === 'vi'
                          ? trig.vi
                          : trig.en;
                    return (
                      <tr key={rec.pullNumber} className="hover:bg-slate-800/35">
                        <td className="px-4 py-2.5 font-mono text-slate-300">
                          #{rec.pullNumber}
                        </td>
                        <td className="px-4 py-2.5 font-mono text-slate-400">
                          {rec.pityABefore} / {rec.pityBBefore}
                        </td>
                        <td className="px-4 py-2.5">
                          <span
                            className={`inline-block rounded border px-2 py-0.5 font-mono text-[11px] font-semibold whitespace-nowrap ${trig.className}`}
                          >
                            {trigLabel}
                          </span>
                        </td>
                        <td className={`px-4 py-2.5 ${POOL_BADGE[rec.pool]}`}>
                          Pool {rec.pool}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono font-bold text-slate-100">
                          OVR {rec.ovr}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
