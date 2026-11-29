import React from 'react';
import { Check, X, ShieldCheck, AlertCircle } from 'lucide-react';

export default function ReadBackCard({
  readBackText,
  readBackStatus,
  onConfirm
}) {
  return (
    <article
      data-component-id="card-action"
      className="bg-surface-container-lowest border-2 border-primary/60 rounded-xl p-gutter-md shadow-sm"
    >
      <div className="flex items-center justify-between gap-gutter-sm mb-gutter-xs">
        <span className="font-label text-label-sm text-primary uppercase tracking-wide font-bold">
          Verbal Read-Back Check (सत्यापन)
        </span>
        {readBackStatus === 'confirmed' && (
          <span className="inline-flex items-center gap-1 font-label text-label-sm text-routine font-semibold bg-routine-container px-2 py-0.5 rounded-full">
            <ShieldCheck className="w-3.5 h-3.5" />
            Confirmed (पुष्टि हुई)
          </span>
        )}
        {readBackStatus === 'rejected' && (
          <span className="inline-flex items-center gap-1 font-label text-label-sm text-urgent font-semibold bg-urgent-container px-2 py-0.5 rounded-full">
            <AlertCircle className="w-3.5 h-3.5" />
            Needs Correction
          </span>
        )}
      </div>

      <p className="font-devanagari text-devanagari-lg text-on-surface mb-gutter-md leading-relaxed">
        &ldquo;{readBackText}&rdquo;
      </p>

      <div className="grid grid-cols-2 gap-gutter-sm">
        <button
          type="button"
          onClick={() => onConfirm(true)}
          className="inline-flex items-center justify-center gap-gutter-xs py-2.5 px-gutter-md rounded-lg bg-routine text-on-routine font-label text-label-md hover:opacity-95 active:scale-98 transition-all shadow-sm"
        >
          <Check className="w-4 h-4 stroke-[2.5]" />
          <span>Haan (हाँ - सही है)</span>
        </button>
        <button
          type="button"
          onClick={() => onConfirm(false)}
          className="inline-flex items-center justify-center gap-gutter-xs py-2.5 px-gutter-md rounded-lg bg-surface-container-low text-on-surface border border-outline-variant font-label text-label-md hover:bg-surface-container active:scale-98 transition-all"
        >
          <X className="w-4 h-4 stroke-[2.5]" />
          <span>Nahi (नहीं - गलत है)</span>
        </button>
      </div>
    </article>
  );
}
