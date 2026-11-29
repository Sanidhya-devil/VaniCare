import React from 'react';
import { ClipboardList, ShieldAlert, Sparkles } from 'lucide-react';
import ClinicalTerm from './ClinicalTerm.jsx';

export default function SoapCard({
  soap,
  activePopover,
  setActivePopover,
  onPlayOriginal
}) {
  const { subjective, objective, assessment, plan } = soap;

  return (
    <article
      data-component-id="card-elevated"
      className="bg-surface-container-lowest border border-outline-variant rounded-xl p-gutter-lg shadow-xs flex flex-col gap-gutter-lg"
    >
      {/* SOAP Header */}
      <div className="flex items-center justify-between border-b border-outline-variant pb-gutter-sm flex-wrap gap-2">
        <div className="flex items-center gap-gutter-sm">
          <div className="w-7 h-7 rounded-md bg-primary-container text-primary flex items-center justify-center">
            <ClipboardList className="w-4 h-4" />
          </div>
          <h3 className="font-title text-title-lg text-on-surface font-bold">
            Live Structured SOAP Summary
          </h3>
        </div>
        <span className="font-body text-body-sm text-on-surface-variant flex items-center gap-1">
          <Sparkles className="w-3.5 h-3.5 text-primary" />
          Click any clinical term to inspect verbatim spoken word
        </span>
      </div>

      {/* S — Subjective */}
      <div className="flex flex-col gap-gutter-xs">
        <h4 className="font-label text-label-md text-primary uppercase tracking-wider font-bold">
          S — Subjective (रोगी द्वारा बताया गया)
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md bg-surface-container-low/60 rounded-xl p-gutter-md border border-outline-variant/60">
          <div>
            <span className="block font-label text-label-sm text-on-surface-variant mb-1 font-semibold">
              Chief Complaint
            </span>
            <ClinicalTerm
              id="cc"
              term={subjective?.chiefComplaint?.term}
              original={subjective?.chiefComplaint?.original}
              activePopover={activePopover}
              setActivePopover={setActivePopover}
              onPlayOriginal={onPlayOriginal}
            />
          </div>

          <div>
            <span className="block font-label text-label-sm text-on-surface-variant mb-1 font-semibold">
              Duration
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <ClinicalTerm
                id="dur"
                term={subjective?.duration?.value}
                original={subjective?.duration?.original}
                activePopover={activePopover}
                setActivePopover={setActivePopover}
                onPlayOriginal={onPlayOriginal}
              />
              {subjective?.duration?.auditTag && (
                <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-urgent-container text-on-urgent-container font-label text-label-sm font-semibold border border-urgent/30">
                  {subjective.duration.auditTag}
                </span>
              )}
            </div>
          </div>

          <div>
            <span className="block font-label text-label-sm text-on-surface-variant mb-1 font-semibold">
              Severity
            </span>
            <ClinicalTerm
              id="sev"
              term={subjective?.severity?.term}
              original={subjective?.severity?.original}
              activePopover={activePopover}
              setActivePopover={setActivePopover}
              onPlayOriginal={onPlayOriginal}
            />
          </div>

          <div>
            <span className="block font-label text-label-sm text-on-surface-variant mb-1 font-semibold">
              Associated Symptoms
            </span>
            <div className="flex flex-wrap gap-1.5">
              {!subjective?.associatedSymptoms || subjective.associatedSymptoms.length === 0 ? (
                <span className="text-body-sm text-outline italic">None reported</span>
              ) : (
                subjective.associatedSymptoms.map((sym, idx) => (
                  <ClinicalTerm
                    key={'sym-' + idx}
                    id={'sym-' + idx}
                    term={sym.term}
                    original={sym.original}
                    activePopover={activePopover}
                    setActivePopover={setActivePopover}
                    onPlayOriginal={onPlayOriginal}
                  />
                ))
              )}
            </div>
          </div>

          <div>
            <span className="block font-label text-label-sm text-on-surface-variant mb-1 font-semibold">
              Medications Taken
            </span>
            <ClinicalTerm
              id="meds"
              term={subjective?.medications?.term}
              original={subjective?.medications?.original}
              activePopover={activePopover}
              setActivePopover={setActivePopover}
              onPlayOriginal={onPlayOriginal}
            />
          </div>

          <div>
            <span className="block font-label text-label-sm text-on-surface-variant mb-1 font-semibold">
              Known Drug Allergies
            </span>
            <ClinicalTerm
              id="allergy"
              term={subjective?.allergies?.term}
              original={subjective?.allergies?.original}
              activePopover={activePopover}
              setActivePopover={setActivePopover}
              onPlayOriginal={onPlayOriginal}
            />
          </div>
        </div>
      </div>

      {/* O — Objective */}
      <div className="flex flex-col gap-gutter-xs">
        <div className="flex items-center justify-between gap-gutter-sm flex-wrap">
          <h4 className="font-label text-label-md text-primary uppercase tracking-wider font-bold">
            O — Objective (परीक्षण / मापन)
          </h4>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-surface-container text-on-surface-variant font-label text-label-sm border border-outline-variant/60">
            <ShieldAlert className="w-3.5 h-3.5 text-urgent" />
            <span className="italic">{objective?.disclaimer || 'No clinical exam performed'}</span>
          </span>
        </div>
        <ul className="flex flex-wrap gap-gutter-sm bg-surface-container-low/60 rounded-xl p-gutter-md border border-outline-variant/60">
          {objective?.vitals?.map((v, i) => (
            <li
              key={i}
              className="px-3 py-1 rounded-lg bg-surface-container-lowest border border-outline-variant font-body text-body-sm text-on-surface font-medium tabular-nums shadow-2xs"
            >
              {v}
            </li>
          ))}
        </ul>
      </div>

      {/* A (Assessment) & P (Plan) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
        <div className="bg-surface-container-low/60 rounded-xl p-gutter-md border border-outline-variant/60">
          <div className="flex items-center justify-between mb-1.5">
            <h4 className="font-label text-label-md text-primary uppercase tracking-wider font-bold">
              A — Assessment
            </h4>
            <span className="font-label text-label-sm px-2 py-0.5 rounded bg-surface-container text-outline font-bold">
              NO DIAGNOSIS
            </span>
          </div>
          <p className="font-label text-label-md text-on-surface font-semibold mb-1">
            {assessment?.triageLevel}
          </p>
          <p className="font-body text-body-sm text-on-surface-variant leading-relaxed">
            {assessment?.redFlags}
          </p>
        </div>

        <div className="bg-surface-container-low/60 rounded-xl p-gutter-md border border-outline-variant/60 flex flex-col justify-between">
          <div>
            <h4 className="font-label text-label-md text-primary uppercase tracking-wider mb-1.5 font-bold">
              P — Plan (कार्य योजना)
            </h4>
            <p className="font-title text-title-md text-on-surface font-semibold">
              {plan}
            </p>
          </div>
          <p className="font-body text-body-sm text-on-surface-variant mt-2 italic">
            Awaiting attending physician examination &amp; clinical orders.
          </p>
        </div>
      </div>
    </article>
  );
}
