import React, { useEffect } from 'react';
import { Calculator, X } from 'lucide-react';
import type { FormulaExplanation } from '../engine/formulaExplanations';
import type { Language } from '../i18n/translations';

interface FormulaModalProps {
  info: FormulaExplanation | null;
  lang: Language;
  onClose: () => void;
}

export const FormulaModal: React.FC<FormulaModalProps> = ({ info, lang, onClose }) => {
  useEffect(() => {
    if (!info) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [info, onClose]);

  if (!info) return null;

  const labels =
    lang === 'vi'
      ? {
          closeAria: 'Đóng cửa sổ công thức',
          currentResult: 'Giá trị hiện tại',
          formulaLabel: 'Công thức tính',
          calcLabel: 'Thay số thực tế',
          explainLabel: 'Giải thích cách tính',
          closeBtn: 'Đóng',
        }
      : {
          closeAria: 'Close formula dialog',
          currentResult: 'Current Value',
          formulaLabel: 'Formula',
          calcLabel: 'Substituted Calculation',
          explainLabel: 'How It Works',
          closeBtn: 'Close',
        };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="formula-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl rounded-2xl border border-slate-700/80 bg-[#111827] shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-800/90 px-5 py-4">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-400">
              <Calculator className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{info.badge}</span>
            </div>
            <h2
              id="formula-modal-title"
              className="mt-1 font-display text-base font-bold text-slate-100 sm:text-lg"
            >
              {info.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={labels.closeAria}
            className="rounded-lg border border-slate-700/70 bg-[#0B111E] p-1.5 text-slate-400 transition-colors hover:border-slate-600 hover:text-slate-100"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-4 px-5 py-4">
          <div className="flex items-baseline justify-between gap-3 rounded-xl border border-slate-800 bg-[#0B111E] px-4 py-3">
            <span className="text-xs font-medium text-slate-400">{labels.currentResult}</span>
            <span className="font-mono text-lg font-bold text-amber-300 tabular-nums">
              {info.resultValue}
            </span>
          </div>

          <div>
            <div className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400">
              {labels.formulaLabel}
            </div>
            <div className="overflow-x-auto rounded-lg border border-slate-800 bg-[#0B111E] px-3.5 py-2.5 font-mono text-xs text-teal-300 sm:text-[13px]">
              {info.formula}
            </div>
          </div>

          <div>
            <div className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400">
              {labels.calcLabel}
            </div>
            <div className="overflow-x-auto rounded-lg border border-slate-800 bg-[#0B111E] px-3.5 py-2.5 font-mono text-xs text-slate-200 sm:text-[13px]">
              {info.calculation}
            </div>
          </div>

          <div>
            <div className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400">
              {labels.explainLabel}
            </div>
            <p className="text-xs leading-relaxed text-slate-300 sm:text-sm">
              {info.explanation}
            </p>
          </div>
        </div>

        <div className="flex justify-end border-t border-slate-800/90 px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-700 bg-[#161F30] px-4 py-1.5 text-xs font-semibold text-slate-200 transition-colors hover:border-slate-600 hover:bg-[#1D283E]"
          >
            {labels.closeBtn}
          </button>
        </div>
      </div>
    </div>
  );
};
