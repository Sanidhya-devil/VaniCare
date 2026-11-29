import React from 'react';
import { History, ArrowRight } from 'lucide-react';

export default function AuditFeed({ auditFeed }) {
  return (
    <section className="bg-surface-container-lowest border border-outline-variant rounded-xl p-gutter-md">
      <div className="flex items-center justify-between mb-gutter-sm">
        <h3 className="font-label text-label-md text-on-surface font-semibold flex items-center gap-1.5">
          <History className="w-4 h-4 text-primary" />
          <span>Self-Correction Audit Feed (सत्यापन इतिहास)</span>
        </h3>
        <span className="font-body text-body-sm text-outline tabular-nums">
          {auditFeed.length} updates recorded
        </span>
      </div>

      {auditFeed.length === 0 ? (
        <p className="font-body text-body-sm text-outline italic">
          No mid-sentence corrections recorded yet in this intake session.
        </p>
      ) : (
        <div className="flex flex-wrap gap-gutter-sm">
          {auditFeed.map((item) => (
            <div
              key={item.id}
              className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-surface-container-low border border-outline-variant text-body-sm shadow-2xs"
            >
              <span className="font-label text-label-sm text-on-surface-variant tabular-nums font-mono">
                {item.time}
              </span>
              <span className="font-label text-label-sm text-on-surface font-semibold">
                {item.field}:
              </span>
              <span className="font-body text-body-sm text-primary font-semibold flex items-center gap-1">
                {item.change}
              </span>
              <span className="font-body text-body-sm text-on-surface-variant hidden sm:inline">
                · {item.reason}
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
