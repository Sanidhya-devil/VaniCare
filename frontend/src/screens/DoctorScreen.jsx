import React, { useState } from 'react';
import {
  Stethoscope,
  ShieldCheck,
  AlertTriangle,
  Siren,
  ClipboardList,
  History,
  FileJson,
  Printer,
  RotateCcw,
  Info,
  Volume2,
  Check,
  Clock,
  Users,
  LogOut,
  MessageSquare,
  X,
  Copy,
  ChevronRight,
  ShieldAlert
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useSession } from '../context/SessionContext.jsx';
import { speechService } from '../utils/speech.js';

export default function DoctorScreen({ onLogout }) {
  const { currentUser, logout } = useAuth();
  const { cases, activeCase, selectCase } = useSession();

  const [activePopover, setActivePopover] = useState(null);
  const [modalMode, setModalMode] = useState(null); // null | 'json' | 'print'
  const [showTranscriptDrawer, setShowTranscriptDrawer] = useState(false);
  const [copied, setCopied] = useState(false);

  const { soap, auditFeed, messages } = activeCase;
  const { subjective, objective, assessment, plan } = soap;

  const doctorName = currentUser?.name || 'Dr. Rajesh Mehta, MD';
  const doctorReg = currentUser?.regNumber || 'MCI-2018-847291';
  const doctorCouncil = currentUser?.council || 'Delhi Medical Council';

  const isEmergency = activeCase.triage === 'emergency';
  const isUrgent = activeCase.triage === 'urgent';

  const urgencyStyles = isEmergency
    ? {
        banner: 'bg-emergency-container border-emergency/40 text-on-emergency-container ring-1 ring-emergency/30',
        badge: 'bg-emergency text-on-emergency font-bold shadow-sm animate-pulse',
        icon: Siren,
        label: 'EMERGENCY / तत्काल आपातकालीन (STAT)'
      }
    : isUrgent
    ? {
        banner: 'bg-urgent-container border-urgent/40 text-on-urgent-container',
        badge: 'bg-urgent text-on-urgent font-bold shadow-2xs',
        icon: AlertTriangle,
        label: 'URGENT / प्राथमिकता'
      }
    : {
        banner: 'bg-routine-container border-routine/40 text-on-routine-container',
        badge: 'bg-routine text-on-routine font-bold shadow-2xs',
        icon: ShieldCheck,
        label: 'ROUTINE / गैर-आपातकालीन'
      };

  const UrgencyIcon = urgencyStyles.icon;

  const handlePlayOriginalAudio = (text) => {
    speechService.speak(text, 'hi-IN');
  };

  const jsonPayload = JSON.stringify(
    {
      consultationId: activeCase.id,
      patient: `${activeCase.name}, ${activeCase.ageSex}`,
      token: activeCase.token,
      mobile: activeCase.mobile,
      doctor: `${doctorName} (${doctorReg})`,
      triageLevel: activeCase.triageTitle,
      triageRationale: activeCase.triageRationale,
      soapNote: {
        Subjective: {
          ChiefComplaint: subjective?.chiefComplaint?.term,
          Duration: subjective?.duration,
          DurationCorrectionAudit: subjective?.durationBadge,
          Severity: subjective?.severity,
          AssociatedSymptoms: subjective?.associatedSymptoms?.map(
            (s) => `${s.term} [${s.hinglish}]`
          ),
          Medications: subjective?.medications?.term,
          Allergies: subjective?.allergies?.term
        },
        Objective: {
          Vitals: objective?.vitals,
          Watermark: objective?.disclaimer
        },
        Assessment: {
          TriagePriority: assessment?.triageLevel,
          RedFlags: assessment?.redFlags
        },
        Plan: plan
      },
      auditHistory: auditFeed
    },
    null,
    2
  );

  const handleCopyJson = () => {
    navigator.clipboard.writeText(jsonPayload);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-surface flex flex-col justify-between">
      {/* 1. Top Clinical Navigation & Physician Identity Bar */}
      <header className="bg-surface-container-lowest border-b border-outline-variant px-gutter-md md:px-gutter-xl py-3 shadow-2xs">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-gutter-md flex-wrap">
          <div className="flex items-center gap-gutter-md">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-xl bg-primary text-on-primary flex items-center justify-center font-bold shadow-xs">
                <Stethoscope className="w-5 h-5" />
              </div>
              <div>
                <span className="font-headline text-title-md font-bold text-on-surface block leading-tight">
                  VaniCare OPD
                </span>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-primary">
                  Clinician Workstation
                </span>
              </div>
            </div>

            <div className="hidden lg:block h-7 w-px bg-outline-variant" />

            {/* Doctor Profile & NMC Badge */}
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-label text-label-md font-bold text-on-surface">
                {doctorName}
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-routine-container text-on-routine-container border border-routine/30 text-label-sm font-semibold">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>NMC Verified ✅ ({doctorReg})</span>
              </span>
              <span className="hidden xl:inline text-body-sm text-on-surface-variant font-medium">
                · {doctorCouncil} · Room #3
              </span>
            </div>
          </div>

          <div className="flex items-center gap-gutter-sm">
            <div className="hidden md:flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-container-low border border-outline-variant text-label-sm text-on-surface-variant">
              <Users className="w-3.5 h-3.5 text-primary" />
              <span>Queue: <strong>3 Active</strong></span>
            </div>

            <button
              type="button"
              onClick={() => {
                logout();
                if (onLogout) onLogout();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface-container-low hover:bg-error-container/40 text-on-surface-variant hover:text-error border border-outline-variant text-label-sm transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>लॉग आउट</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="max-w-7xl w-full mx-auto p-gutter-md md:p-gutter-lg flex flex-col gap-gutter-md flex-1">
        {/* 2. Live OPD Patient Queue Strip */}
        <div className="flex items-center gap-gutter-sm overflow-x-auto pb-1">
          <span className="font-label text-label-sm text-on-surface-variant font-bold uppercase tracking-wider shrink-0 mr-1">
            OPD Queue:
          </span>
          {cases.map((c) => {
            const isActive = c.id === activeCase.id;
            const isEmg = c.triage === 'emergency';
            const isUrg = c.triage === 'urgent';
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => selectCase(c.id)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border transition-all shrink-0 ${
                  isActive
                    ? 'bg-surface-container-lowest border-primary shadow-sm ring-1 ring-primary'
                    : 'bg-surface-container-low border-outline-variant hover:border-primary/50'
                }`}
              >
                <span
                  className={`w-2.5 h-2.5 rounded-full ${
                    isEmg ? 'bg-emergency animate-pulse' : isUrg ? 'bg-urgent' : 'bg-routine'
                  }`}
                />
                <span className="font-label text-label-md font-bold text-on-surface">
                  {c.token} · {c.name}
                </span>
                <span
                  className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                    isEmg
                      ? 'bg-emergency-container text-on-emergency-container font-bold'
                      : isUrg
                      ? 'bg-urgent-container text-on-urgent-container'
                      : 'bg-routine-container text-on-routine-container'
                  }`}
                >
                  {c.queueBadge}
                </span>
              </button>
            );
          })}
        </div>

        {/* 3. Action Toolbar & Active Patient Status Header */}
        <div className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-gutter-md shadow-2xs flex flex-wrap items-center justify-between gap-gutter-md">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-headline text-headline-sm font-bold text-on-surface">
                {activeCase.name}, {activeCase.ageSex}
              </h2>
              <span className="font-mono text-label-sm px-2 py-0.5 rounded-full bg-primary-container text-on-primary-container font-semibold">
                {activeCase.token}
              </span>
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full font-label text-label-sm font-bold ${
                  isEmergency
                    ? 'bg-emergency text-on-emergency animate-pulse'
                    : 'bg-routine-container text-on-routine-container border border-routine/30'
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-current" />
                <span>{activeCase.intakeStatus}</span>
              </span>
            </div>
            <p className="font-body text-body-sm text-on-surface-variant mt-0.5 font-medium">
              Mobile: {activeCase.mobile} · Assigned: {doctorName} (OPD Room 3)
            </p>
          </div>

          <div className="flex items-center gap-gutter-sm flex-wrap">
            <button
              type="button"
              onClick={() => setShowTranscriptDrawer((p) => !p)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border font-label text-label-md transition-colors ${
                showTranscriptDrawer
                  ? 'bg-primary text-on-primary border-primary'
                  : 'bg-surface-container-lowest border-outline-variant hover:bg-surface-container-low text-on-surface'
              }`}
            >
              <MessageSquare className="w-4 h-4" />
              <span>Transcript ({messages.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setModalMode('json')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-container-lowest border border-outline-variant hover:bg-surface-container-low font-label text-label-md transition-colors"
            >
              <FileJson className="w-4 h-4 text-primary" />
              <span>Export JSON</span>
            </button>
            <button
              type="button"
              onClick={() => setModalMode('print')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-container-lowest border border-outline-variant hover:bg-surface-container-low font-label text-label-md transition-colors"
            >
              <Printer className="w-4 h-4 text-primary" />
              <span>Print/PDF</span>
            </button>
          </div>
        </div>

        {/* 4. Full-Width Triage Urgency Header */}
        <div
          className={`rounded-2xl border p-gutter-md flex flex-col sm:flex-row sm:items-center gap-gutter-md transition-all ${urgencyStyles.banner}`}
        >
          <div className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-label text-label-md shrink-0 self-start sm:self-center ${urgencyStyles.badge}`}>
            <UrgencyIcon className="w-4 h-4 shrink-0" />
            <span>{urgencyStyles.label}</span>
          </div>
          <p className="font-body text-body-md font-semibold leading-relaxed">
            {activeCase.triageRationale}
          </p>
        </div>

        {/* 5. Main Clinical Workspace Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-md">
          {/* Left Column (65%): Live Structured S-O-A-P Card */}
          <div className="lg:col-span-8 flex flex-col gap-gutter-md">
            <article className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-gutter-lg shadow-xs flex flex-col gap-gutter-lg">
              <div className="flex items-center justify-between border-b border-outline-variant pb-gutter-sm flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <ClipboardList className="w-5 h-5 text-primary" />
                  <h3 className="font-title text-title-lg font-bold text-on-surface">
                    Live Structured SOAP Summary
                  </h3>
                </div>
                <span className="text-body-sm text-on-surface-variant">
                  Click any clinical term to view patient verbatim word
                </span>
              </div>

              {/* S — Subjective */}
              <div className="flex flex-col gap-gutter-xs">
                <h4 className="font-label text-label-md text-primary uppercase tracking-wider font-bold">
                  S — Subjective
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md bg-surface-container-low/60 rounded-xl p-gutter-md border border-outline-variant/60">
                  {/* Chief Complaint */}
                  <div>
                    <span className="block font-label text-label-sm text-on-surface-variant mb-1 font-semibold">
                      Chief Complaint
                    </span>
                    <span className="relative inline-block">
                      <button
                        type="button"
                        onClick={() => setActivePopover(activePopover === 'cc' ? null : 'cc')}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-primary-container text-on-primary-container border border-primary/20 hover:border-primary font-label text-label-md font-semibold transition-colors"
                      >
                        <span>{subjective?.chiefComplaint?.term}</span>
                        <Info className="w-3.5 h-3.5 text-primary" />
                      </button>

                      {activePopover === 'cc' && (
                        <div className="absolute left-0 top-full mt-2 z-50 w-80 bg-surface-container-lowest border border-outline-variant rounded-2xl p-gutter-md shadow-2xl animate-bubble">
                          <div className="flex items-center justify-between pb-1.5 border-b border-outline-variant/60 mb-2">
                            <span className="font-label text-label-xs font-bold text-primary uppercase tracking-wider">
                              Patient Verbatim Audio
                            </span>
                            <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-routine-container text-on-routine-container font-semibold">
                              {subjective?.chiefComplaint?.confidence}
                            </span>
                          </div>
                          <p className="font-devanagari text-title-sm text-on-surface font-semibold mb-1">
                            &ldquo;{subjective?.chiefComplaint?.verbatimHi}&rdquo;
                          </p>
                          <p className="font-body text-body-sm text-on-surface-variant italic mb-2">
                            {subjective?.chiefComplaint?.verbatimEn}
                          </p>
                          <div className="flex items-center justify-between pt-1 border-t border-outline-variant/40">
                            <button
                              type="button"
                              onClick={() => handlePlayOriginalAudio(subjective?.chiefComplaint?.verbatimHi)}
                              className="inline-flex items-center gap-1 font-label text-label-sm text-primary hover:underline font-semibold"
                            >
                              <Volume2 className="w-3.5 h-3.5" />
                              <span>Listen snippet</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setActivePopover(null)}
                              className="px-2 py-1 rounded bg-surface-container-low text-label-sm font-semibold"
                            >
                              Dismiss
                            </button>
                          </div>
                        </div>
                      )}
                    </span>
                  </div>

                  {/* Duration */}
                  <div>
                    <span className="block font-label text-label-sm text-on-surface-variant mb-1 font-semibold">
                      Duration
                    </span>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-label text-label-md font-bold text-on-surface">
                        {subjective?.duration}
                      </span>
                      {subjective?.durationBadge && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-urgent-container text-on-urgent-container font-label text-label-sm font-semibold border border-urgent/30">
                          {subjective.durationBadge}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Severity */}
                  <div>
                    <span className="block font-label text-label-sm text-on-surface-variant mb-1 font-semibold">
                      Severity
                    </span>
                    <span className="font-label text-label-md font-medium text-on-surface">
                      {subjective?.severity}
                    </span>
                  </div>

                  {/* Associated Symptoms */}
                  <div>
                    <span className="block font-label text-label-sm text-on-surface-variant mb-1 font-semibold">
                      Associated Symptoms
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {subjective?.associatedSymptoms?.map((sym, idx) => (
                        <span key={idx} className="relative inline-block">
                          <button
                            type="button"
                            onClick={() => setActivePopover(activePopover === 'sym-' + idx ? null : 'sym-' + idx)}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-surface-container-low border border-outline-variant hover:border-primary text-label-sm font-medium text-on-surface"
                          >
                            <span>{sym.term}</span>
                            <Info className="w-3 h-3 text-outline" />
                          </button>
                          {activePopover === 'sym-' + idx && (
                            <div className="absolute left-0 top-full mt-2 z-50 w-72 bg-surface-container-lowest border border-outline-variant rounded-xl p-3 shadow-xl animate-bubble">
                              <p className="font-devanagari text-body-md font-semibold text-on-surface mb-1">
                                &ldquo;{sym.verbatimHi}&rdquo;
                              </p>
                              <p className="text-body-sm text-on-surface-variant italic mb-2">
                                {sym.verbatimEn}
                              </p>
                              <div className="flex justify-between items-center pt-1 border-t border-outline-variant/40">
                                <span className="text-[11px] text-outline">{sym.confidence}</span>
                                <button
                                  type="button"
                                  onClick={() => setActivePopover(null)}
                                  className="text-label-sm text-primary font-semibold"
                                >
                                  Close
                                </button>
                              </div>
                            </div>
                          )}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Medications */}
                  <div>
                    <span className="block font-label text-label-sm text-on-surface-variant mb-1 font-semibold">
                      Medications Reported
                    </span>
                    <span className="font-body text-body-sm text-on-surface font-medium">
                      {subjective?.medications?.term}
                    </span>
                  </div>

                  {/* Allergies */}
                  <div>
                    <span className="block font-label text-label-sm text-on-surface-variant mb-1 font-semibold">
                      Known Allergies
                    </span>
                    <span className="font-body text-body-sm text-on-surface font-medium">
                      {subjective?.allergies?.term}
                    </span>
                  </div>
                </div>
              </div>

              {/* O — Objective */}
              <div className="flex flex-col gap-gutter-xs">
                <div className="flex items-center justify-between gap-gutter-sm flex-wrap">
                  <h4 className="font-label text-label-md text-primary uppercase tracking-wider font-bold">
                    O — Objective
                  </h4>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-surface-container text-on-surface-variant font-label text-label-sm border border-outline-variant">
                    <ShieldAlert className="w-3.5 h-3.5 text-urgent" />
                    <span className="italic">{objective?.disclaimer}</span>
                  </span>
                </div>
                <ul className="flex flex-wrap gap-gutter-sm bg-surface-container-low/60 rounded-xl p-gutter-md border border-outline-variant/60">
                  {objective?.vitals?.map((v, i) => (
                    <li
                      key={i}
                      className="px-3 py-1 rounded-lg bg-surface-container-lowest border border-outline-variant font-body text-body-sm text-on-surface font-medium tabular-nums"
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
                    <span className="font-label text-label-xs px-2 py-0.5 rounded bg-surface-container text-outline font-bold">
                      NO DIAGNOSIS
                    </span>
                  </div>
                  <p className="font-label text-label-md text-on-surface font-bold mb-1">
                    {assessment?.triageLevel}
                  </p>
                  <p className="font-body text-body-sm text-on-surface-variant leading-relaxed">
                    {assessment?.redFlags}
                  </p>
                </div>

                <div className="bg-surface-container-low/60 rounded-xl p-gutter-md border border-outline-variant/60 flex flex-col justify-between">
                  <div>
                    <h4 className="font-label text-label-md text-primary uppercase tracking-wider mb-1.5 font-bold">
                      P — Plan
                    </h4>
                    <p className="font-title text-title-sm text-on-surface font-bold">
                      {plan}
                    </p>
                  </div>
                  <p className="font-body text-body-sm text-on-surface-variant mt-2 italic">
                    Awaiting physical exam, vitals verification, and diagnostic orders.
                  </p>
                </div>
              </div>
            </article>
          </div>

          {/* Right Column (35%): Audit Feed & Live Voice Transcript Drawer */}
          <div className="lg:col-span-4 flex flex-col gap-gutter-md">
            {/* Self-Correction Audit Feed */}
            <section className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-gutter-md shadow-2xs">
              <div className="flex items-center justify-between mb-gutter-sm">
                <h3 className="font-label text-label-md text-on-surface font-bold flex items-center gap-1.5">
                  <History className="w-4 h-4 text-primary" />
                  <span>Self-Correction Audit Feed</span>
                </h3>
                <span className="font-body text-body-sm text-outline tabular-nums">
                  {auditFeed.length} updates
                </span>
              </div>

              <div className="flex flex-col gap-gutter-sm">
                {auditFeed.map((item) => (
                  <div
                    key={item.id}
                    className="p-2.5 rounded-xl bg-surface-container-low border border-outline-variant text-body-sm flex flex-col gap-0.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-label text-label-sm text-on-surface font-bold">
                        {item.field}
                      </span>
                      <span className="font-mono text-xs text-outline">{item.time}</span>
                    </div>
                    <span className="font-mono text-sm text-primary font-bold">
                      {item.change}
                    </span>
                    <span className="text-body-xs text-on-surface-variant">
                      · {item.reason}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            {/* Live Patient Voice Transcript Drawer / Box */}
            <section className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-gutter-md shadow-2xs flex-1 flex flex-col">
              <div className="flex items-center justify-between mb-gutter-sm pb-1 border-b border-outline-variant/60">
                <h3 className="font-label text-label-md text-on-surface font-bold flex items-center gap-1.5">
                  <MessageSquare className="w-4 h-4 text-secondary" />
                  <span>Patient Spoken Transcript</span>
                </h3>
                <span className="text-xs text-outline font-mono">Bilingual</span>
              </div>

              <div className="flex flex-col gap-gutter-sm max-h-72 overflow-y-auto pr-1">
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className={`p-2.5 rounded-xl border text-sm ${
                      m.sender === 'patient'
                        ? 'bg-patient-bubble border-primary/20 text-on-patient-bubble'
                        : 'bg-surface-container-low border-outline-variant text-on-surface'
                    }`}
                  >
                    <p className="font-devanagari font-medium text-xs text-on-surface leading-relaxed">
                      {m.hi}
                    </p>
                    <p className="font-body text-xs text-on-surface-variant italic mt-1">
                      {m.en}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      </main>

      {/* Footer Safety Disclaimer */}
      <footer className="bg-surface-container-lowest border-t border-outline-variant px-gutter-md py-3 text-center text-on-surface-variant text-body-sm flex items-center justify-between max-w-7xl mx-auto w-full flex-wrap gap-2">
        <p className="flex items-center gap-1.5">
          <Stethoscope className="w-4 h-4 text-primary" />
          <span>Intake support only. The attending doctor makes all diagnostic and therapeutic decisions.</span>
        </p>
        <span className="font-mono text-xs text-outline">
          DPDP Act 2023 Ephemeral Memory Compliant
        </span>
      </footer>

      {/* Modals for JSON and Print */}
      {modalMode && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-on-surface/50 backdrop-blur-xs flex items-center justify-center p-gutter-lg animate-bubble"
        >
          <div className="bg-surface-container-lowest border border-outline-variant rounded-2xl max-w-xl w-full p-gutter-xl shadow-2xl flex flex-col gap-gutter-md max-h-[90vh]">
            <div className="flex items-center justify-between pb-2 border-b border-outline-variant">
              <h3 className="font-headline text-title-lg text-on-surface font-bold">
                {modalMode === 'json' ? 'Clinical JSON (ABDM / FHIR Format)' : 'OPD Case Summary Printout'}
              </h3>
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="w-8 h-8 rounded-full bg-surface-container-low flex items-center justify-center hover:bg-surface-container"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {modalMode === 'json' ? (
              <div className="flex flex-col gap-3">
                <pre className="bg-surface-container-low border border-outline-variant rounded-xl p-gutter-md text-xs font-mono overflow-x-auto max-h-80 text-on-surface leading-relaxed">
                  {jsonPayload}
                </pre>
                <div className="flex items-center justify-between">
                  <span className="text-body-sm text-on-surface-variant">
                    Ready for EHR / Hospital Information System write-back
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyJson}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-on-primary font-label text-label-md font-bold hover:bg-on-primary-container transition-colors shadow-xs"
                  >
                    {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    <span>{copied ? 'Copied!' : 'Copy JSON'}</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                <div className="bg-surface-container-low border border-outline-variant rounded-xl p-gutter-md text-body-md text-on-surface flex flex-col gap-2">
                  <div className="border-b border-outline-variant pb-2">
                    <p className="font-bold text-title-md">{doctorName} · {doctorReg}</p>
                    <p className="text-body-sm text-on-surface-variant">{doctorCouncil} · OPD Room #3</p>
                  </div>
                  <p><strong>Patient:</strong> {activeCase.name}, {activeCase.ageSex} ({activeCase.token})</p>
                  <p><strong>Chief Complaint:</strong> {subjective?.chiefComplaint?.term} [{subjective?.chiefComplaint?.hinglish}]</p>
                  <p><strong>Duration:</strong> {subjective?.duration} ({subjective?.durationBadge})</p>
                  <p><strong>Triage Assessment:</strong> {assessment?.triageLevel}</p>
                  <p><strong>Plan:</strong> {plan}</p>
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-on-primary font-label text-label-md font-bold"
                  >
                    <Printer className="w-4 h-4" />
                    <span>Print Document</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
