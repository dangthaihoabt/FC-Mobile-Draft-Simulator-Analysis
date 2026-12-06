import React from 'react';
import { TRANSLATIONS, type Language } from '../i18n/translations';
import { LanguageDropdown } from './LanguageDropdown';

export type ActiveTab = 'markov' | 'montecarlo' | 'livedraft';

interface TopBarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  lang: Language;
  onChangeLang: (lang: Language) => void;
}

const TAB_ORDER: ActiveTab[] = ['markov', 'montecarlo', 'livedraft'];

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  onSelectTab,
  lang,
  onChangeLang,
}) => {
  const t = TRANSLATIONS[lang];

  return (
    <header className="border-b border-slate-800/80 bg-[#0D1320]">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2.5 px-4 py-3 sm:px-6 md:flex-nowrap md:gap-3 lg:gap-6">
        {/* Brand wordmark */}
        <div className="order-1 font-display text-sm font-bold tracking-tight text-slate-100 whitespace-nowrap shrink-0 sm:text-base lg:text-lg">
          FC Mobile Draft Simulator
        </div>

        {/* Tab navigation */}
        <nav
          aria-label={t.topBar.navAria}
          role="tablist"
          className="order-3 grid w-full grid-cols-3 gap-1 rounded-lg bg-[#131B2C] p-1 md:order-2 md:flex md:w-auto md:items-center"
        >
          {TAB_ORDER.map((tabId) => {
            const selected = activeTab === tabId;
            const tabCopy = t.topBar.tabs[tabId];
            return (
              <button
                key={tabId}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => onSelectTab(tabId)}
                className={`rounded-md px-2 py-2 text-center text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 md:px-2.5 lg:px-3.5 lg:text-sm ${
                  selected
                    ? 'bg-[#1D283E] text-amber-400'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                <span className="md:hidden">{tabCopy.mobileLabel}</span>
                <span className="hidden md:inline">{tabCopy.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Top-right language selector */}
        <div className="order-2 md:order-3">
          <LanguageDropdown lang={lang} onChangeLang={onChangeLang} />
        </div>
      </div>
    </header>
  );
};

