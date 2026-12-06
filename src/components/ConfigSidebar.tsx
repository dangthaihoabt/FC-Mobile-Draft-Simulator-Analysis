import React, { useEffect, useState } from 'react';
import { AlertTriangle, ChevronDown, ChevronUp, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { normalizeRates } from '../engine/defaults';
import type { FormulaTarget } from '../engine/formulaExplanations';
import type { PoolId, SimulatorParams } from '../engine/types';
import { TRANSLATIONS, type Language } from '../i18n/translations';

interface ConfigSidebarProps {
  params: SimulatorParams;
  lang: Language;
  onChangeParams: (next: SimulatorParams) => void;
  onResetDefaults: () => void;
  onNormalizeTo100: () => void;
  onInspectFormula: (target: FormulaTarget) => void;
}

const POOL_ACCENTS: Record<PoolId, string> = {
  A: 'text-amber-400',
  B: 'text-indigo-400',
  C: 'text-teal-400',
};

const ITERATION_OPTIONS: number[] = [10000, 50000, 100000];

type NumericParamField = 'maxOvr' | 'pityB' | 'pityA' | 'budgetK' | 'iterationsN';

export const ConfigSidebar: React.FC<ConfigSidebarProps> = ({
  params,
  lang,
  onChangeParams,
  onResetDefaults,
  onNormalizeTo100,
  onInspectFormula,
}) => {
  const t = TRANSLATIONS[lang].config;
  const [mobileExpanded, setMobileExpanded] = useState(false);
  const [drafts, setDrafts] = useState<Record<NumericParamField, string>>({
    maxOvr: String(params.maxOvr),
    budgetK: String(params.budgetK),
    pityB: String(params.pityB),
    pityA: String(params.pityA),
    iterationsN: String(params.iterationsN),
  });

  useEffect(() => {
    setDrafts({
      maxOvr: String(params.maxOvr),
      budgetK: String(params.budgetK),
      pityB: String(params.pityB),
      pityA: String(params.pityA),
      iterationsN: String(params.iterationsN),
    });
  }, [params.maxOvr, params.budgetK, params.pityB, params.pityA, params.iterationsN]);

  const normalized = normalizeRates(params.tiers);
  const sumDelta = Math.abs(normalized.totalPercent - 100);
  const hasSumWarning = sumDelta > 0.005;

  const handleParamInput = (field: NumericParamField, raw: string, minAllowed: number | null) => {
    setDrafts((prev) => ({ ...prev, [field]: raw }));
    if (raw.trim() === '' || raw.trim() === '-') return;
    const parsed = parseInt(raw, 10);
    if (Number.isNaN(parsed)) return;
    if (minAllowed !== null && parsed < minAllowed) return;
    onChangeParams({ ...params, [field]: parsed });
  };

  const handleParamBlur = (field: NumericParamField, minAllowed: number | null) => {
    const raw = drafts[field].trim();
    const parsed = parseInt(raw, 10);
    if (raw === '' || Number.isNaN(parsed) || (minAllowed !== null && parsed < minAllowed)) {
      setDrafts((prev) => ({ ...prev, [field]: String(params[field]) }));
      return;
    }
    if (parsed !== params[field]) {
      onChangeParams({ ...params, [field]: parsed });
    } else {
      setDrafts((prev) => ({ ...prev, [field]: String(parsed) }));
    }
  };

  const updateTierRate = (tierId: string, raw: string) => {
    const parsed = parseFloat(raw);
    const safeVal = Number.isNaN(parsed) ? 0 : Math.max(0, parsed);
    const nextTiers = params.tiers.map((t) =>
      t.id === tierId ? { ...t, ratePercent: safeVal } : t
    );
    onChangeParams({ ...params, tiers: nextTiers });
  };

  return (
    <aside
      aria-label={t.asideAria}
      className="w-full shrink-0 rounded-xl border border-slate-800/90 bg-[#111827] lg:w-[384px]"
    >
      {/* Mobile/tablet compact control bar */}
      <div className="flex items-center justify-between gap-2 px-4 py-3 lg:hidden">
        <button
          type="button"
          aria-expanded={mobileExpanded}
          onClick={() => setMobileExpanded((prev) => !prev)}
          className="inline-flex items-center gap-2 text-left min-w-0 rounded-md py-1 pr-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
        >
          <SlidersHorizontal className="h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
          <span className="font-display text-sm font-semibold text-slate-100 whitespace-nowrap">
            {t.mobileConfig}
          </span>
          <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-400 whitespace-nowrap">
            <span>{mobileExpanded ? t.mobileCollapse : t.mobileEdit}</span>
            {mobileExpanded ? (
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </span>
        </button>

        <button
          type="button"
          onClick={onResetDefaults}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-[#161F30] px-2.5 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-slate-600 hover:bg-[#1D283E] whitespace-nowrap shrink-0"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t.resetDefault}</span>
        </button>
      </div>

      <div className={`${mobileExpanded ? 'block border-t border-slate-800/80' : 'hidden'} lg:block`}>
      {/* Parameters section */}
      <div className="border-b border-slate-800/80 p-5">
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <SlidersHorizontal className="h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
            <h2 className="font-display text-[15px] font-semibold text-slate-100 whitespace-nowrap">
              {t.paramsHeading}
            </h2>
          </div>

          <button
            type="button"
            onClick={onResetDefaults}
            className="hidden lg:inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-[#161F30] px-2.5 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-slate-600 hover:bg-[#1D283E] whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.resetDefault}</span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="input-max-ovr"
              className="mb-1.5 block text-xs font-medium text-slate-400"
            >
              {t.maxOvrLabel}
            </label>
            <input
              id="input-max-ovr"
              type="number"
              value={drafts.maxOvr}
              onChange={(e) => handleParamInput('maxOvr', e.target.value, null)}
              onBlur={() => handleParamBlur('maxOvr', null)}
              className="w-full rounded-lg border border-slate-700/80 bg-[#0B111E] px-3 py-2 font-mono text-sm font-medium text-slate-100 tabular-nums focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="input-budget-k"
              className="mb-1.5 block text-xs font-medium text-slate-400"
            >
              {t.budgetKLabel}
            </label>
            <input
              id="input-budget-k"
              type="number"
              min={1}
              value={drafts.budgetK}
              onChange={(e) => handleParamInput('budgetK', e.target.value, 1)}
              onBlur={() => handleParamBlur('budgetK', 1)}
              className="w-full rounded-lg border border-slate-700/80 bg-[#0B111E] px-3 py-2 font-mono text-sm font-medium text-slate-100 tabular-nums focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="input-pity-b"
              className="mb-1.5 block text-xs font-medium text-indigo-300"
            >
              {t.pityBLabel}
            </label>
            <input
              id="input-pity-b"
              type="number"
              min={1}
              value={drafts.pityB}
              onChange={(e) => handleParamInput('pityB', e.target.value, 1)}
              onBlur={() => handleParamBlur('pityB', 1)}
              className="w-full rounded-lg border border-slate-700/80 bg-[#0B111E] px-3 py-2 font-mono text-sm font-medium text-slate-100 tabular-nums focus:border-indigo-400 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="input-pity-a"
              className="mb-1.5 block text-xs font-medium text-amber-300"
            >
              {t.pityALabel}
            </label>
            <input
              id="input-pity-a"
              type="number"
              min={1}
              value={drafts.pityA}
              onChange={(e) => handleParamInput('pityA', e.target.value, 1)}
              onBlur={() => handleParamBlur('pityA', 1)}
              className="w-full rounded-lg border border-slate-700/80 bg-[#0B111E] px-3 py-2 font-mono text-sm font-medium text-slate-100 tabular-nums focus:border-amber-400 focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-4 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="input-iterations-n"
              className="text-xs font-medium text-slate-400"
            >
              {t.iterationsNLabel}
            </label>
            <span className="text-[11px] text-slate-500">{t.iterationsHint}</span>
          </div>

          <input
            id="input-iterations-n"
            type="number"
            min={1}
            value={drafts.iterationsN}
            onChange={(e) => handleParamInput('iterationsN', e.target.value, 1)}
            onBlur={() => handleParamBlur('iterationsN', 1)}
            className="w-full rounded-lg border border-slate-700/80 bg-[#0B111E] px-3 py-2 font-mono text-sm font-medium text-slate-100 tabular-nums focus:border-amber-400 focus:outline-none"
          />

          <div
            role="group"
            aria-label={t.quickIterationsAria}
            className="grid grid-cols-3 gap-1 rounded-lg bg-[#0B111E] p-1 border border-slate-800"
          >
            {ITERATION_OPTIONS.map((nVal) => {
              const active = params.iterationsN === nVal;
              return (
                <button
                  key={nVal}
                  type="button"
                  onClick={() => onChangeParams({ ...params, iterationsN: nVal })}
                  className={`rounded-md py-1.5 font-mono text-xs font-semibold tabular-nums transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#1D283E] text-amber-400'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {(nVal / 1000).toFixed(0)}k
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Base Drop Rate Table */}
      <div className="p-5">
        <div className="mb-3 flex items-baseline justify-between gap-2">
          <h2 className="font-display text-base font-semibold text-slate-100">
            {t.dropRateHeading}
          </h2>
          <button
            type="button"
            onClick={() => onInspectFormula({ kind: 'totalPercent' })}
            className="cursor-pointer rounded px-1 py-0.5 text-xs text-slate-400 tabular-nums whitespace-nowrap transition-colors hover:bg-slate-800/60"
          >
            {t.totalLabel}{' '}
            <span
              className={`font-mono font-semibold underline decoration-dotted underline-offset-4 ${
                hasSumWarning ? 'text-amber-400 decoration-amber-400/60' : 'text-teal-400 decoration-teal-400/60'
              }`}
            >
              {normalized.totalPercent.toFixed(2)}%
            </span>
          </button>
        </div>

        {hasSumWarning && (
          <div
            role="alert"
            className="mb-4 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-200"
          >
            <div className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
              <div className="space-y-2">
                <p>
                  {t.sumWarningPrefix}{' '}
                  <span className="font-mono font-semibold tabular-nums">
                    {normalized.totalPercent.toFixed(2)}%
                  </span>{' '}
                  {t.sumWarningSuffix}
                </p>
                <button
                  type="button"
                  onClick={onNormalizeTo100}
                  className="rounded-md bg-amber-500 px-2.5 py-1 font-semibold text-slate-950 transition-colors hover:bg-amber-400"
                >
                  {t.normalizeButton}
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="space-y-4">
          {(['A', 'B', 'C'] as const).map((pool) => {
            const accentText = POOL_ACCENTS[pool];
            const poolTiers = params.tiers.filter((tItem) => tItem.pool === pool);
            const poolTotal = normalized.poolTotalsPercent[pool];

            return (
              <div key={pool}>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className={`font-semibold ${accentText}`}>{t.poolLabels[pool]}</span>
                  <button
                    type="button"
                    onClick={() => onInspectFormula({ kind: 'poolTotal', pool })}
                    className="cursor-pointer rounded px-1 py-0.5 font-mono text-slate-400 tabular-nums underline decoration-dotted decoration-slate-600 underline-offset-4 transition-colors hover:bg-slate-800/60 hover:text-slate-200"
                  >
                    {t.totalLabel} {poolTotal.toFixed(2)}%
                  </button>
                </div>

                <div className="divide-y divide-slate-800/70 rounded-lg border border-slate-800/80 bg-[#0B111E]">
                  {poolTiers.map((tier) => {
                    const ovrValue = params.maxOvr - tier.offset;
                    const weightEntry = normalized.poolWeights[pool].find(
                      (w) => w.offset === tier.offset
                    );
                    const internalPct = (weightEntry?.internalWeight ?? 0) * 100;

                    return (
                      <div
                        key={tier.id}
                        className="flex items-center justify-between gap-2 px-3 py-1.5"
                      >
                        <div className="flex items-baseline gap-2 min-w-0">
                          <label
                            htmlFor={`rate-${tier.id}`}
                            className="font-mono text-xs font-semibold text-slate-200 tabular-nums whitespace-nowrap"
                          >
                            OVR {ovrValue}
                          </label>
                          <button
                            type="button"
                            onClick={() =>
                              onInspectFormula({ kind: 'internalShare', offset: tier.offset })
                            }
                            className="cursor-pointer rounded px-1 py-0.5 text-[11px] text-slate-500 tabular-nums whitespace-nowrap underline decoration-dotted decoration-slate-700 underline-offset-3 transition-colors hover:bg-slate-800/60 hover:text-slate-300"
                          >
                            · {internalPct.toFixed(1)}% {t.internalShareSuffix}
                          </button>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <input
                            id={`rate-${tier.id}`}
                            type="number"
                            step="0.05"
                            min={0}
                            max={100}
                            aria-label={`${t.rateAriaPrefix} ${ovrValue} (%)`}
                            value={tier.ratePercent}
                            onChange={(e) => updateTierRate(tier.id, e.target.value)}
                            className="w-20 rounded border border-slate-700/70 bg-[#131B2C] px-2 py-1 text-right font-mono text-xs text-slate-100 tabular-nums focus:border-amber-400 focus:outline-none"
                          />
                          <span className="font-mono text-xs text-slate-500">%</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      </div>
    </aside>
  );
};
