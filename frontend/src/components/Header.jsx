import React from 'react';
import { AudioLines, Globe } from 'lucide-react';

export default function Header({
  scenarios,
  activeScenarioId,
  onSelectScenario,
  langPref,
  onToggleLang
}) {
  return (
    <header className="flex flex-col gap-gutter-md">
      <div className="flex items-center justify-between gap-gutter-sm flex-wrap">
        <div className="flex items-center gap-gutter-sm">
          <div className="w-10 h-10 rounded-lg bg-primary text-on-primary flex items-center justify-center shadow-sm">
            <AudioLines className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-headline text-title-lg text-on-surface leading-tight">
                VaniCare
              </h1>
              <span className="text-[10px] font-semibold tracking-wider uppercase px-1.5 py-0.5 rounded bg-primary-container text-on-primary-container">
                v1.0 OPD
              </span>
            </div>
            <p className="font-body text-body-sm text-on-surface-variant">
              Voice-First Clinical Intake · Hindi / Hinglish
            </p>
          </div>
        </div>

        <div className="flex items-center gap-gutter-sm">
          <button
            type="button"
            onClick={onToggleLang}
            className="inline-flex items-center gap-1.5 px-gutter-sm py-1 rounded-full bg-surface-container-low border border-outline-variant hover:border-primary/50 text-on-surface-variant font-label text-label-sm transition-colors"
            title="Toggle caption transliteration"
          >
            <Globe className="w-3.5 h-3.5 text-primary" />
            <span>{langPref === 'hi' ? 'हिंदी (Devanagari)' : 'Hinglish (Roman)'}</span>
          </button>
          <span className="px-gutter-sm py-1 rounded-full bg-surface-container-low border border-outline-variant font-label text-label-sm text-on-surface-variant hidden sm:inline">
            Zero-Typing Mode
          </span>
        </div>
      </div>

      {/* Demo patient scenario selector */}
      <div
        className="bg-surface-container-low p-gutter-xs rounded-lg border border-outline-variant grid grid-cols-3 gap-gutter-xs"
        role="group"
        aria-label="Demo Patient Scenarios"
      >
        {Object.values(scenarios).map((sc) => {
          const active = sc.id === activeScenarioId;
          return (
            <button
              key={sc.id}
              type="button"
              onClick={() => onSelectScenario(sc.id)}
              className={`${
                active
                  ? 'bg-surface-container-lowest text-primary shadow-sm border border-outline-variant/60 font-semibold'
                  : 'text-on-surface-variant hover:text-on-surface'
              } py-gutter-xs px-gutter-sm rounded-md font-label text-label-sm text-center transition-colors duration-state-change truncate`}
            >
              {sc.label}
            </button>
          );
        })}
      </div>
    </header>
  );
}
