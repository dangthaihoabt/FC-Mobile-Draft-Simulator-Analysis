import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { TRANSLATIONS, type Language } from '../i18n/translations';

interface LanguageDropdownProps {
  lang: Language;
  onChangeLang: (next: Language) => void;
}

const VietnamFlag: React.FC<{ className?: string }> = ({ className = 'size-5' }) => (
  <svg
    viewBox="0 0 24 24"
    className={`shrink-0 rounded-full ${className}`}
    aria-hidden="true"
  >
    <clipPath id="vn-flag-clip">
      <circle cx="12" cy="12" r="12" />
    </clipPath>
    <g clipPath="url(#vn-flag-clip)">
      <rect width="24" height="24" fill="#DA251D" />
      <polygon
        points="12,5.2 13.55,9.95 18.55,9.95 14.5,12.88 16.05,17.65 12,14.72 7.95,17.65 9.5,12.88 5.45,9.95 10.45,9.95"
        fill="#FFCD00"
      />
    </g>
  </svg>
);

const UkFlag: React.FC<{ className?: string }> = ({ className = 'size-5' }) => (
  <svg
    viewBox="0 0 24 24"
    className={`shrink-0 rounded-full ${className}`}
    aria-hidden="true"
  >
    <clipPath id="uk-flag-clip">
      <circle cx="12" cy="12" r="12" />
    </clipPath>
    <g clipPath="url(#uk-flag-clip)">
      <rect width="24" height="24" fill="#012169" />
      <path d="M0,0 L24,24 M24,0 L0,24" stroke="#FFFFFF" strokeWidth="4.2" />
      <path d="M0,0 L24,24 M24,0 L0,24" stroke="#C8102E" strokeWidth="2.2" />
      <path d="M12,0 V24 M0,12 H24" stroke="#FFFFFF" strokeWidth="6.4" />
      <path d="M12,0 V24 M0,12 H24" stroke="#C8102E" strokeWidth="3.8" />
    </g>
  </svg>
);

const FLAG_BY_LANG: Record<Language, React.FC<{ className?: string }>> = {
  vi: VietnamFlag,
  en: UkFlag,
};

const LANG_OPTIONS: Language[] = ['vi', 'en'];

export const LanguageDropdown: React.FC<LanguageDropdownProps> = ({ lang, onChangeLang }) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const t = TRANSLATIONS[lang];
  const ActiveFlag = FLAG_BY_LANG[lang];

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        aria-label={t.languageSelectorAria}
        aria-haspopup="menu"
        aria-expanded={open}
        data-state={open ? 'open' : 'closed'}
        onClick={() => setOpen((prev) => !prev)}
        className="flex items-center justify-between gap-2.5 rounded-full border border-slate-700/70 bg-white/5 px-3 py-2 text-xs font-medium text-slate-100 transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 sm:min-w-[152px] sm:px-3.5 sm:text-sm whitespace-nowrap"
      >
        <span className="flex items-center justify-start gap-2">
          <ActiveFlag className="size-4 sm:size-5" />
          <span>{t.languages[lang]}</span>
        </span>
        <ChevronDown
          className={`size-4 shrink-0 text-slate-300 transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          role="menu"
          aria-label={t.languageSelectorAria}
          className="absolute right-0 z-50 mt-2 w-44 rounded-xl border border-slate-700/80 bg-[#131B2C] p-1.5 shadow-xl"
        >
          {LANG_OPTIONS.map((option) => {
            const FlagIcon = FLAG_BY_LANG[option];
            const selected = option === lang;
            return (
              <button
                key={option}
                type="button"
                role="menuitemradio"
                aria-checked={selected}
                onClick={() => {
                  onChangeLang(option);
                  setOpen(false);
                }}
                className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium transition-colors sm:text-sm ${
                  selected
                    ? 'bg-[#1D283E] text-amber-400'
                    : 'text-slate-200 hover:bg-white/5 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <FlagIcon className="size-4 sm:size-5" />
                  <span>{t.languages[option]}</span>
                </span>
                {selected && <Check className="size-3.5 shrink-0 text-amber-400" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
