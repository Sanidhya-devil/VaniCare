import React from 'react';
import { X, Printer, Volume2, ShieldCheck, HeartPulse } from 'lucide-react';
import { speechService } from '../utils/speech.js';

export default function OpdSlipModal({
  isOpen,
  onClose,
  patientCase,
  doctorName = 'Dr. Rajesh Mehta, MD',
  doctorReg = 'MCI-2018-847291',
  doctorCouncil = 'Delhi Medical Council',
  prescription = null,
  isPatientView = false
}) {
  if (!isOpen || !patientCase) return null;

  const subjective = patientCase.soap?.subjective || {};
  const isEmergency = patientCase.triage === 'emergency';

  const rx = prescription || patientCase.prescription || {
    medicines: [],
    clinicalNotes: '',
    followUpDays: 3
  };

  const medicines = rx.medicines || [];
  const clinicalNotes = rx.clinicalNotes || '';
  const followUpDays = rx.followUpDays ?? 3;

  const handleSpeakInstructions = () => {
    const medNames = medicines.map((m, idx) => `दवा ${idx + 1}: ${m.name}, मात्रा ${m.dosage}, समय ${m.timing}, ${m.instruction}`).join('। ');
    const speechText = `परामर्श पर्ची: डॉक्टर ${doctorName} द्वारा। ${medNames}। सामान्य सलाह: ${clinicalNotes}। ${followUpDays > 0 ? `${followUpDays} दिन बाद दोबारा दिखाएं।` : ''}`;
    speechService.speak(speechText, 'hi-IN');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-on-surface/50 backdrop-blur-xs flex items-center justify-center p-gutter-sm md:p-gutter-lg animate-bubble"
    >
      <div className="bg-surface-container-lowest border border-outline-variant rounded-2xl max-w-3xl w-full p-gutter-lg md:p-gutter-xl shadow-2xl flex flex-col gap-gutter-md max-h-[94vh]">
        {/* Header Modal Bar */}
        <div className="flex items-center justify-between pb-2 border-b border-outline-variant print:hidden">
          <div className="flex items-center gap-2">
            <h3 className="font-headline text-title-lg text-on-surface font-bold">
              Government Hospital OPD Slip (बहिःरंग रोगी परामर्श पर्ची)
            </h3>
            {isPatientView && (
              <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
                <span>डिजिटल सत्यापित</span>
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {isPatientView && (
              <button
                type="button"
                onClick={handleSpeakInstructions}
                className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg bg-surface-container-low hover:bg-surface-container text-primary border border-outline-variant transition-colors"
                title="दवाओं के निर्देश सुनें (Listen to prescription instructions)"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>निर्देश सुनें</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="w-8 h-8 rounded-full bg-surface-container-low flex items-center justify-center hover:bg-surface-container transition-colors text-on-surface-variant hover:text-on-surface cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Authentic Indian Government Hospital OPD Consultation & Prescription Slip */}
        <div className="flex flex-col gap-4 overflow-y-auto">
          <div
            id="opd-print-slip"
            className="bg-white text-slate-900 p-6 rounded-xl border border-slate-300 font-sans shadow-xs flex flex-col gap-4 text-xs"
          >
            {/* Hospital Header Banner */}
            <div className="border-b-2 border-slate-900 pb-3 text-center flex flex-col items-center">
              <span className="text-2xl mb-1">🏛️</span>
              <h2 className="font-extrabold text-base uppercase tracking-wide text-slate-900">
                राजकीय जिला चिकित्सालय, जयपुर (चिकित्सा एवं स्वास्थ्य विभाग, राजस्थान)
              </h2>
              <h3 className="font-bold text-sm tracking-wide text-slate-700">
                DISTRICT HOSPITAL JAIPUR · OUTPATIENT DEPARTMENT (OPD)
              </h3>
              <p className="text-[11px] text-slate-500 font-medium mt-0.5">
                NABH Accredited · Ayushman Bharat Digital Mission (ABDM) Facility ID: RJ-JPR-DH03
              </p>
              <div className="mt-2 bg-slate-900 text-white font-bold text-[11px] px-3 py-0.5 rounded-full uppercase tracking-wider">
                OPD Clinical Consultation & Prescription Slip / परामर्श पर्ची
              </div>
            </div>

            {/* Patient & Doctor Demographics Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-slate-50 p-3 rounded-lg border border-slate-200 text-xs">
              <div>
                <span className="text-slate-500 block text-[10px] uppercase font-bold">OPD Token / पर्ची सं.:</span>
                <strong className="text-slate-900 text-sm font-mono">{patientCase.token}</strong>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px] uppercase font-bold">Patient Name / नाम:</span>
                <strong className="text-slate-900">{patientCase.name}</strong> ({patientCase.ageSex})
              </div>
              <div>
                <span className="text-slate-500 block text-[10px] uppercase font-bold">Contact / मो.:</span>
                <span className="text-slate-800 font-mono">{patientCase.mobile}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px] uppercase font-bold">Consultation Date:</span>
                <span className="text-slate-800">
                  {new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px] uppercase font-bold">Doctor / चिकित्सक:</span>
                <strong className="text-slate-900">{doctorName}</strong>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px] uppercase font-bold">Council Reg / पंजीकरण:</span>
                <span className="text-slate-800 font-mono">{doctorReg}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px] uppercase font-bold">OPD Room / कक्ष:</span>
                <strong className="text-slate-900">Room #3 (General Medicine)</strong>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px] uppercase font-bold">Triage Priority:</span>
                <strong className={isEmergency ? 'text-red-700 font-bold' : 'text-emerald-700'}>
                  {patientCase.triageTitle || 'Routine Queue'}
                </strong>
              </div>
            </div>

            {/* Clinical Intake Summary */}
            <div className="border border-slate-200 rounded-lg p-2.5 bg-slate-50/50">
              <span className="text-slate-700 uppercase font-bold text-[10px] tracking-wider block mb-1">
                Clinical Intake Findings (रोगी द्वारा बताए गए मुख्य लक्षण):
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <p>
                  <strong>Chief Complaint:</strong> {subjective?.chiefComplaint?.term || subjective?.chiefComplaint?.clinical || 'Not recorded'} ({subjective?.duration && subjective.duration !== 'pending' ? subjective.duration : 'Duration unstated'})
                </p>
                <p>
                  <strong>Severity:</strong> {subjective?.severity && subjective.severity !== 'pending' ? subjective.severity : 'Unstated'}
                </p>
                <p>
                  <strong>Associated Symptoms:</strong>{' '}
                  {subjective?.associatedSymptoms?.map((s) => s.term).join(', ') || 'None reported'}
                </p>
                <p>
                  <strong>Drug Allergies:</strong>{' '}
                  <span className="text-red-700 font-bold">
                    {subjective?.allergies?.term || 'No known allergies'}
                  </span>
                </p>
              </div>
            </div>

            {/* ℞ Prescription Table */}
            <div>
              <div className="flex items-center gap-1.5 mb-1.5">
                <span className="font-serif font-extrabold text-xl text-slate-900">℞</span>
                <span className="uppercase font-bold text-xs text-slate-800 tracking-wider">
                  Prescription (औषधि परामर्श):
                </span>
              </div>
              <table className="w-full border-collapse border border-slate-300 text-xs">
                <thead>
                  <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-300 text-[11px]">
                    <th className="border border-slate-300 p-1.5 w-8 text-center">#</th>
                    <th className="border border-slate-300 p-1.5">Medicine Name</th>
                    <th className="border border-slate-300 p-1.5">Dosage</th>
                    <th className="border border-slate-300 p-1.5">Timings / Frequency</th>
                    <th className="border border-slate-300 p-1.5">Duration</th>
                    <th className="border border-slate-300 p-1.5">Instructions</th>
                  </tr>
                </thead>
                <tbody>
                  {medicines.map((m, i) => (
                    <tr key={i} className="border-b border-slate-200">
                      <td className="border border-slate-300 p-1.5 text-center font-bold font-mono">{i + 1}</td>
                      <td className="border border-slate-300 p-1.5 font-bold text-slate-900">{m.name}</td>
                      <td className="border border-slate-300 p-1.5">{m.dosage}</td>
                      <td className="border border-slate-300 p-1.5 font-semibold text-slate-800">{m.timing}</td>
                      <td className="border border-slate-300 p-1.5">{m.duration}</td>
                      <td className="border border-slate-300 p-1.5 italic text-slate-600">{m.instruction}</td>
                    </tr>
                  ))}
                  {medicines.length === 0 && (
                    <tr>
                      <td colSpan={6} className="text-center p-3 text-slate-500 italic">
                        No oral medications prescribed. Symptomatic relief advised.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Doctor Notes & Follow-Up */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-slate-200 pt-3">
              <div>
                <span className="text-slate-600 uppercase font-bold text-[10px] block mb-0.5">
                  Advice & Diet / सामान्य परामर्श:
                </span>
                <p className="text-slate-800 italic leading-relaxed">
                  &bull; {clinicalNotes || 'Maintain adequate oral hydration. Soft digestible diet.'}
                </p>
                <p className="text-slate-800 font-semibold mt-1">
                  &bull; Follow-Up: Review after {followUpDays > 0 ? `${followUpDays} days` : 'SOS'} or report immediately if warning signs develop.
                </p>
              </div>

              {/* Doctor Digital Stamp Signature */}
              <div className="flex flex-col items-end justify-end text-right">
                <div className="border border-slate-300 p-2 rounded bg-slate-50/80 text-center w-56">
                  {patientCase.intakeStatus === 'ATTENDED' || patientCase.queueBadge === 'COMPLETED' || Boolean(patientCase.prescription) ? (
                    <span className="text-[10px] text-emerald-800 font-bold block">✓ DIGITALLY SIGNED &amp; VERIFIED</span>
                  ) : (
                    <span className="text-[10px] text-amber-700 font-bold block">PROVISIONAL OPD SLIP (DRAFT)</span>
                  )}
                  <p className="font-bold text-slate-900 text-xs mt-0.5">{doctorName}</p>
                  <p className="text-[10px] text-slate-600 font-mono">Reg. No: {doctorReg}</p>
                  <p className="text-[9px] text-slate-500 font-mono">{new Date().toLocaleString()}</p>
                </div>
                <span className="text-[9px] text-slate-400 mt-1">
                  Authorized for Jan Aushadhi & Govt. Pharmacy dispensing
                </span>
              </div>
            </div>

            {/* Patient Footer Notice */}
            {isPatientView && (
              <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-2.5 text-center text-emerald-900 text-[11px] font-medium print:hidden">
                ℹ️ <strong>मरीज़ों के लिए सूचना:</strong> इस पर्ची को दिखाकर अस्पताल के दवा वितरण काउंटर या नज़दीकी जन औषधि केंद्र से दवाएं प्राप्त करें।
              </div>
            )}
          </div>

          {/* Print Action Bar */}
          <div className="flex items-center justify-between pt-2 border-t border-outline-variant print:hidden">
            <span className="text-xs text-on-surface-variant font-medium">
              Tip: Use system print dialog to save as PDF or print on OPD letterhead.
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 rounded-lg border border-outline-variant text-on-surface font-label text-label-md font-semibold hover:bg-surface-container-low transition-colors"
              >
                बंद करें (Close)
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-on-primary font-label text-label-md font-bold hover:bg-on-primary-container shadow-sm transition-colors cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>Print Slip / Save PDF</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
