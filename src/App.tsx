import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ConfigSidebar } from './components/ConfigSidebar';
import { FormulaModal } from './components/FormulaModal';
import { LiveDraftTab } from './components/LiveDraftTab';
import { MarkovAnalyticsTab } from './components/MarkovAnalyticsTab';
import { MonteCarloTab } from './components/MonteCarloTab';
import { TopBar, type ActiveTab } from './components/TopBar';
import { createDefaultParams, scaleTiersTo100 } from './engine/defaults';
import { buildFormulaExplanation, type FormulaTarget } from './engine/formulaExplanations';
import {
  createMonteCarloAccumulator,
  executeLivePulls,
  finalizeMonteCarloSummary,
  runMonteCarloChunk,
  solveFiniteBudgetExact,
  solveMarkovExact,
} from './engine/gachaMath';
import type { MonteCarloSummary, PullRecord, SimulatorParams } from './engine/types';
import type { Language } from './i18n/translations';

const LANG_STORAGE_KEY = 'fc_draft_lab_lang';

function getInitialLanguage(): Language {
  if (typeof window !== 'undefined') {
    const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'vi' || saved === 'en') return saved;
  }
  return 'vi';
}

export default function App() {
  const [params, setParams] = useState<SimulatorParams>(() => createDefaultParams());
  const [activeTab, setActiveTab] = useState<ActiveTab>('markov');
  const [lang, setLang] = useState<Language>(getInitialLanguage);

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }, [lang]);

  // Exact analytical Markov & Finite-K solutions (synchronous & instantaneous)
  const markovSolution = useMemo(() => solveMarkovExact(params), [params]);
  const exactBudget = useMemo(() => solveFiniteBudgetExact(params), [params]);
  const [formulaTarget, setFormulaTarget] = useState<FormulaTarget | null>(null);

  // Monte Carlo simulation state (chunked non-blocking execution)
  const [mcSummary, setMcSummary] = useState<MonteCarloSummary | null>(null);
  const [mcProgress, setMcProgress] = useState<number>(0);
  const [isSimulating, setIsSimulating] = useState<boolean>(false);
  const mcRunIdRef = useRef<number>(0);
  const mcTimerRef = useRef<number | null>(null);

  const startMonteCarlo = useCallback((targetParams: SimulatorParams) => {
    if (mcTimerRef.current !== null) {
      window.clearTimeout(mcTimerRef.current);
      mcTimerRef.current = null;
    }

    const runId = ++mcRunIdRef.current;
    const totalN = Math.max(1, Math.round(targetParams.iterationsN || 1));
    const horizon = Math.max(Math.max(1, Math.round(targetParams.budgetK || 1)), 700);
    const chunkSize = Math.max(50, Math.min(2500, totalN, Math.floor(350000 / horizon)));
    const acc = createMonteCarloAccumulator(targetParams.budgetK);

    setIsSimulating(true);
    setMcProgress(0);

    const processChunk = () => {
      if (mcRunIdRef.current !== runId) return;

      const remaining = totalN - acc.iterationsDone;
      const batch = Math.min(chunkSize, remaining);
      if (batch > 0) {
        runMonteCarloChunk(acc, targetParams, batch);
      }

      const ratio = acc.iterationsDone / totalN;
      setMcProgress(ratio);

      if (acc.iterationsDone < totalN) {
        mcTimerRef.current = window.setTimeout(processChunk, 0);
      } else {
        setMcSummary(finalizeMonteCarloSummary(acc));
        setIsSimulating(false);
        mcTimerRef.current = null;
      }
    };

    mcTimerRef.current = window.setTimeout(processChunk, 0);
  }, []);

  // Re-run Monte Carlo automatically when parameters change (with short debounce for typing)
  useEffect(() => {
    const debounceTimer = window.setTimeout(() => {
      startMonteCarlo(params);
    }, 120);

    return () => {
      window.clearTimeout(debounceTimer);
    };
  }, [params, startMonteCarlo]);

  useEffect(() => {
    return () => {
      mcRunIdRef.current += 1;
      if (mcTimerRef.current !== null) {
        window.clearTimeout(mcTimerRef.current);
      }
    };
  }, []);

  // Live Draft Tester state
  const [livePityA, setLivePityA] = useState<number>(0);
  const [livePityB, setLivePityB] = useState<number>(0);
  const [liveHistory, setLiveHistory] = useState<PullRecord[]>([]);

  const handlePull = useCallback(
    (count: number) => {
      const { records, nextPityA, nextPityB } = executeLivePulls(
        count,
        livePityA,
        livePityB,
        liveHistory.length,
        params
      );
      setLivePityA(nextPityA);
      setLivePityB(nextPityB);
      // Prepend newest pulls first for immediate log visibility
      setLiveHistory((prev) => [...records.reverse(), ...prev]);
    },
    [livePityA, livePityB, liveHistory.length, params]
  );

  const handleResetSession = useCallback(() => {
    setLivePityA(0);
    setLivePityB(0);
    setLiveHistory([]);
  }, []);

  const handleResetDefaults = useCallback(() => {
    setParams(createDefaultParams());
  }, []);

  const handleNormalizeTo100 = useCallback(() => {
    setParams((prev) => ({
      ...prev,
      tiers: scaleTiersTo100(prev.tiers),
    }));
  }, []);

  const activeFormulaInfo = useMemo(
    () =>
      formulaTarget
        ? buildFormulaExplanation(
            formulaTarget,
            { params, markov: markovSolution, exactBudget, mcSummary },
            lang
          )
        : null,
    [formulaTarget, params, markovSolution, exactBudget, mcSummary, lang]
  );

  return (
    <div className="flex min-h-screen flex-col bg-[#0A0E17] text-slate-100">
      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        lang={lang}
        onChangeLang={setLang}
      />

      <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-6 px-4 py-6 sm:px-6 lg:flex-row lg:items-start">
        <ConfigSidebar
          params={params}
          lang={lang}
          onChangeParams={setParams}
          onResetDefaults={handleResetDefaults}
          onNormalizeTo100={handleNormalizeTo100}
          onInspectFormula={setFormulaTarget}
        />

        <div className="min-w-0 flex-1">
          {activeTab === 'markov' && (
            <MarkovAnalyticsTab
              params={params}
              solution={markovSolution}
              lang={lang}
              onInspectFormula={setFormulaTarget}
            />
          )}

          {activeTab === 'montecarlo' && (
            <MonteCarloTab
              params={params}
              summary={mcSummary}
              exactBudget={exactBudget}
              progress={mcProgress}
              isRunning={isSimulating}
              lang={lang}
              onRerun={() => startMonteCarlo(params)}
              onInspectFormula={setFormulaTarget}
            />
          )}

          {activeTab === 'livedraft' && (
            <LiveDraftTab
              params={params}
              pityA={livePityA}
              pityB={livePityB}
              history={liveHistory}
              lang={lang}
              onPull={handlePull}
              onResetSession={handleResetSession}
              onInspectFormula={setFormulaTarget}
            />
          )}
        </div>
      </main>

      <FormulaModal
        info={activeFormulaInfo}
        lang={lang}
        onClose={() => setFormulaTarget(null)}
      />

      <footer className="border-t border-slate-800/60 bg-[#0A0E17]">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-end gap-2.5 px-4 py-2 text-[0.25rem] leading-tight text-slate-500 sm:px-6 sm:text-[0.3rem]">
          <span>©2026 All right reserved</span>
          <a
            href="https://github.com/dangthaihoabt"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-slate-400 transition-colors hover:text-slate-200"
          >
            <svg viewBox="0 0 24 24" className="size-[0.3rem] shrink-0 fill-current sm:size-[0.35rem]" aria-hidden="true">
              <path d="M12 0C5.37 0 0 5.37 0 12c0 5.3 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.73.083-.73 1.205.085 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 21.795 24 17.295 24 12c0-6.63-5.37-12-12-12z" />
            </svg>
            <span>https://github.com/dangthaihoabt</span>
          </a>
        </div>
      </footer>
    </div>
  );
}
