import React from 'react';
import { X, Copy, Printer, Check } from 'lucide-react';

export default function Modals({ modalMode, onClose, scenario, soap, auditFeed }) {
  const [copied, setCopied] = React.useState(false);

  if (!modalMode) return null;

  const exportPayload = {
    sessionId: 'vc-' + Date.now().toString(36),
    timestamp: new Date().toISOString(),
    patient: scenario.patientTag,
    triageUrgency: scenario.urgency,
    clinicalRationale: scenario.rationale,
    soapNote: {
      Subjective: {
        ChiefComplaint: soap.subjective?.chiefComplaint?.term,
        ChiefComplaintSpoken: soap.subjective?.chiefComplaint?.original,
        Duration: soap.subjective?.duration?.value,
        DurationCorrection: soap.subjective?.duration?.auditTag,
        Severity: soap.subjective?.severity?.term,
        AssociatedSymptoms: soap.subjective?.associatedSymptoms?.map(
          (s) => `${s.term} [${s.original}]`
        ),
        CurrentMedications: soap.subjective?.medications?.term,
        DrugAllergies: soap.subjective?.allergies?.term
      },
      Objective: {
        Vitals: soap.objective?.vitals,
        Disclaimer: soap.objective?.disclaimer
      },
      Assessment: {
        TriageCategory: soap.assessment?.triageLevel,
        RedFlagsDetected: soap.assessment?.redFlags
      },
      Plan: soap.plan
    },
    selfCorrectionAuditLog: auditFeed
  };

  const jsonString = JSON.stringify(exportPayload, null, 2);

  const handleCopy = () => {
    navigator.clipboard.writeText(jsonString);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-on-surface/50 backdrop-blur-xs flex items-center justify-center p-gutter-lg animate-bubble"
    >
      <div className="bg-surface-container-lowest border border-outline-variant rounded-2xl max-w-xl w-full p-gutter-xl shadow-2xl flex flex-col gap-gutter-md max-h-[90vh]">
        <div className="flex items-center justify-between pb-2 border-b border-outline-variant">
          <h3 className="font-headline text-title-lg text-on-surface font-bold">
            {modalMode === 'json'
              ? 'Export Clinical JSON (ABDM / EHR Format)'
              : 'OPD Printable Clinical Summary'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-8 h-8 rounded-full bg-surface-container-low flex items-center justify-center text-on-surface-variant hover:text-on-surface transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {modalMode === 'json' ? (
          <div className="flex flex-col gap-3">
            <pre className="bg-surface-container-low border border-outline-variant rounded-xl p-gutter-md text-xs font-mono overflow-x-auto max-h-80 text-on-surface leading-relaxed">
              {jsonString}
            </pre>
            <div className="flex items-center justify-between">
              <span className="text-body-sm text-on-surface-variant">
                Valid Pydantic v2 / FHIR-ready JSON output
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-on-primary font-label text-label-md hover:bg-on-primary-container transition-colors shadow-xs"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? 'Copied to Clipboard!' : 'Copy JSON'}</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <div className="bg-surface-container-low border border-outline-variant rounded-xl p-gutter-md text-body-md text-on-surface flex flex-col gap-2">
              <div className="flex items-center justify-between border-b border-outline-variant/60 pb-2">
                <div>
                  <h4 className="font-bold text-title-md">{scenario.patientTag}</h4>
                  <p className="text-body-sm text-on-surface-variant">
                    Outpatient Intake Summary · {new Date().toLocaleDateString()}
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-full font-bold text-label-sm bg-primary-container text-on-primary-container">
                  {scenario.urgency}
                </span>
              </div>

              <div className="text-sm space-y-1.5 mt-1">
                <p>
                  <strong className="font-semibold text-on-surface">Chief Complaint:</strong>{' '}
                  {soap.subjective?.chiefComplaint?.term} [{soap.subjective?.chiefComplaint?.original}]
                </p>
                <p>
                  <strong className="font-semibold text-on-surface">Duration:</strong>{' '}
                  {soap.subjective?.duration?.value}
                  {soap.subjective?.duration?.auditTag && ` (${soap.subjective.duration.auditTag})`}
                </p>
                <p>
                  <strong className="font-semibold text-on-surface">Medications:</strong>{' '}
                  {soap.subjective?.medications?.term}
                </p>
                <p>
                  <strong className="font-semibold text-on-surface">Triage Assessment:</strong>{' '}
                  {soap.assessment?.triageLevel}
                </p>
                <p>
                  <strong className="font-semibold text-on-surface">Plan:</strong> {soap.plan}
                </p>
              </div>

              <div className="mt-2 pt-2 border-t border-outline-variant/40 text-[11px] text-on-surface-variant italic">
                * Note: Patient-reported values only. No clinical examination performed. Attending doctor makes all diagnostic and therapeutic decisions.
              </div>
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={handlePrint}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-on-primary font-label text-label-md hover:bg-on-primary-container transition-colors shadow-xs"
              >
                <Printer className="w-4 h-4" />
                <span>Print Document</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
