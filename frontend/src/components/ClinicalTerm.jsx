import React from 'react';
import { Info, Volume2, Clock, Check } from 'lucide-react';

export default function ClinicalTerm({
  id,
  term,
  original,
  timestamp = 'Intake turn',
  confidence = '98%',
  activePopover,
  setActivePopover,
  onPlayOriginal
}) {
  const isOpen = activePopover === id;

  if (!term) {
    return <span className="text-body-sm text-outline italic">None reported</span>;
  }

  return (
    <span className="relative inline-block">
      <button
        type="button"
        onClick={() => setActivePopover(isOpen ? null : id)}
        className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-primary-container/60 text-on-primary-container border border-primary/20 hover:border-primary font-label text-label-md transition-colors duration-state-change cursor-pointer"
        aria-expanded={isOpen}
      >
        <span className="font-medium">{term}</span>
        <Info className="w-3 h-3 text-primary shrink-0 opacity-70" />
      </button>

      {isOpen && (
        <div
          role="dialog"
          className="absolute left-0 top-full mt-1.5 z-40 w-72 bg-surface-container-lowest border border-outline-variant rounded-xl p-gutter-md shadow-xl text-left"
        >
          <div className="flex items-center justify-between pb-1.5 border-b border-outline-variant/60 mb-2">
            <span className="font-label text-label-sm text-primary font-semibold uppercase tracking-wider">
              Original Spoken Words
            </span>
            <span className="text-[11px] font-mono px-1.5 py-0.2 rounded bg-routine-container text-on-routine-container font-semibold">
              {confidence} match
            </span>
          </div>

          <div className="bg-patient-bubble rounded-lg p-2.5 border border-primary/20 mb-2.5">
            <p className="font-devanagari text-devanagari-md text-on-surface font-semibold leading-relaxed">
              &ldquo;{original || term}&rdquo;
            </p>
            <p className="font-body text-body-sm text-on-surface-variant mt-1 flex items-center gap-1.5">
              <Clock className="w-3 h-3 text-outline" />
              <span>Captured at: {timestamp}</span>
            </p>
          </div>

          <div className="flex items-center justify-between pt-1">
            {onPlayOriginal ? (
              <button
                type="button"
                onClick={() => onPlayOriginal(original || term)}
                className="inline-flex items-center gap-1 font-label text-label-sm text-primary hover:underline"
              >
                <Volume2 className="w-3.5 h-3.5" />
                Listen audio
              </button>
            ) : <span />}
            <button
              type="button"
              onClick={() => setActivePopover(null)}
              className="px-2 py-1 rounded bg-surface-container-low hover:bg-surface-container font-label text-label-sm text-on-surface transition-colors"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}
    </span>
  );
}
