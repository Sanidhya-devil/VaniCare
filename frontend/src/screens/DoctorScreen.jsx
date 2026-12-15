import React, { useState, useEffect, useRef } from 'react';
import {
  Stethoscope,
  ShieldCheck,
  AlertTriangle,
  Siren,
  ClipboardList,
  History,
  FileJson,
  Printer,
  Info,
  Volume2,
  Check,
  Clock,
  Users,
  LogOut,
  MessageSquare,
  X,
  Copy,
  ShieldAlert,
  Plus,
  Trash2,
  CheckCircle2,
  Maximize2,
  Search,
  User,
  Bot
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useSession } from '../context/SessionContext.jsx';
import { speechService } from '../utils/speech.js';
import OpdSlipModal from '../components/OpdSlipModal.jsx';

const COMMON_OPD_MEDS = [
  { name: 'Tab. Paracetamol 650mg', dosage: '1 tab', timing: 'TDS (8 hrly)', duration: '3 days', instruction: 'After food / खाने के बाद' },
  { name: 'ORS Electrolyte Sachet', dosage: '1 pkt in 1L water', timing: 'As needed', duration: '2 days', instruction: 'Drink throughout day / दिनभर पिएं' },
  { name: 'Tab. Cetirizine 10mg', dosage: '1 tab', timing: 'HS (Bedtime)', duration: '5 days', instruction: 'Night only / रात को सोने से पहले' },
  { name: 'Tab. Pantoprazole 40mg', dosage: '1 tab', timing: 'OD (Morning)', duration: '5 days', instruction: 'Before breakfast / खाली पेट' },
  { name: 'Syr. Cough Expectorant', dosage: '10 ml', timing: 'TDS (8 hrly)', duration: '5 days', instruction: 'With warm water / गुनगुने पानी के साथ' },
  { name: 'Tab. Combiflam (Ibuprofen+PCM)', dosage: '1 tab', timing: 'SOS (If severe pain)', duration: '2 days', instruction: 'After food / दर्द होने पर' }
];

function formatMessageTime(ts) {
  if (!ts) return '';
  if (typeof ts === 'number' || /^\d+(\.\d+)?$/.test(String(ts))) {
    const num = Number(ts);
    const ms = num < 1e12 ? num * 1000 : num;
    const d = new Date(ms);
    if (!Number.isNaN(d.getTime())) {
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
  }
  return String(ts);
}

export default function DoctorScreen({ onLogout, compact = false }) {
  const { currentUser, logout } = useAuth();
  const {
    cases,
    activeCase,
    selectCase,
    savePrescription,
    completeConsultation,
    deleteSession,
    callPatient
  } = useSession();

  const [activePopover, setActivePopover] = useState(null);
  const [modalMode, setModalMode] = useState(null); // null | 'json' | 'print'
  const [showTranscriptDrawer, setShowTranscriptDrawer] = useState(false);
  const [transcriptSearch, setTranscriptSearch] = useState('');
  const [copied, setCopied] = useState(false);
  const [copiedTranscript, setCopiedTranscript] = useState(false);
  const inlineTranscriptEndRef = useRef(null);
  const inlineTranscriptContainerRef = useRef(null);
  const prevMessagesLengthRef = useRef(0);

  // Reset window scroll to top when Doctor screen mounts
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, []);

  // Prescription Suite State
  const [medicines, setMedicines] = useState([]);
  const [clinicalNotes, setClinicalNotes] = useState('');
  const [followUpDays, setFollowUpDays] = useState(3);
  const [isPrescriptionSaved, setIsPrescriptionSaved] = useState(false);
  const [patientCalledSuccess, setPatientCalledSuccess] = useState(false);

  // Custom new medicine form
  const [newMed, setNewMed] = useState({
    name: '',
    dosage: '1 tab',
    timing: 'TDS (Thrice daily)',
    duration: '3 days',
    instruction: 'After food'
  });

  const soap = activeCase?.soap || {
    subjective: { chiefComplaint: null, duration: '', severity: '', associatedSymptoms: [], medications: null, allergies: null },
    objective: { vitals: [], disclaimer: 'No clinical exam performed' },
    assessment: { triageLevel: 'ROUTINE', redFlags: 'None' },
    plan: 'Pending doctor evaluation'
  };
  const subjective = soap.subjective || {};
  const objective = soap.objective || { vitals: [], disclaimer: 'No clinical exam performed' };
  const assessment = soap.assessment || { triageLevel: 'ROUTINE', redFlags: 'None' };
  const plan = soap.plan || 'Pending doctor evaluation';
  const auditFeed = activeCase?.auditFeed || [];
  const messages = activeCase?.messages || [];

  const isDoctorIdentity = currentUser?.role === 'doctor';
  const doctorName = isDoctorIdentity ? currentUser.name : 'Dr. Rajesh Mehta, MD';
  const doctorReg = isDoctorIdentity ? (currentUser.regNumber || 'MCI-2018-847291') : 'MCI-2018-847291';
  const doctorCouncil = isDoctorIdentity ? (currentUser.council || 'Delhi Medical Council') : 'Delhi Medical Council';

  const isEmergency = activeCase?.triage === 'emergency';
  const isUrgent = activeCase?.triage === 'urgent';
  const isCompleted = activeCase?.intakeStatus === 'ATTENDED' || activeCase?.queueBadge === 'COMPLETED';

  // Synchronize prescription state with active case
  useEffect(() => {
    if (!activeCase) return;
    if (activeCase.prescription) {
      setMedicines(activeCase.prescription.medicines || []);
      setClinicalNotes(activeCase.prescription.clinicalNotes || '');
      setFollowUpDays(activeCase.prescription.followUpDays || 3);
    } else {
      const cc = (subjective?.chiefComplaint?.term || '').toLowerCase();
      if (cc.includes('fever') || cc.includes('bukhar')) {
        setMedicines([
          { name: 'Tab. Paracetamol 650mg', dosage: '1 tab', timing: 'TDS (8 hrly)', duration: '3 days', instruction: 'After food / खाने के बाद' },
          { name: 'ORS Electrolyte Sachet', dosage: '1 pkt in 1L water', timing: 'As needed', duration: '2 days', instruction: 'Drink throughout day' }
        ]);
        setClinicalNotes('Viral febrile illness. Maintain adequate oral hydration and bed rest. Sponge if temp > 102°F.');
      } else if (cc.includes('cough') || cc.includes('khaansi')) {
        setMedicines([
          { name: 'Syr. Cough Expectorant', dosage: '10 ml', timing: 'TDS', duration: '5 days', instruction: 'With warm water' },
          { name: 'Tab. Cetirizine 10mg', dosage: '1 tab', timing: 'HS (Bedtime)', duration: '5 days', instruction: 'Night only' }
        ]);
        setClinicalNotes('Upper respiratory bronchial congestion. Steam inhalation BD, avoid cold beverages.');
      } else if (cc.includes('chest') || isEmergency) {
        setMedicines([
          { name: 'Tab. Aspirin 300mg (Dispersible)', dosage: '1 tab', timing: 'STAT', duration: '1 day', instruction: 'Dissolve in water immediately' },
          { name: 'Tab. Clopidogrel 300mg', dosage: '1 tab', timing: 'STAT', duration: '1 day', instruction: 'Stat loading dose' }
        ]);
        setClinicalNotes('CRITICAL: Acute central chest tightness radiating to left arm. Shift immediately to Bay 1 for 12-Lead ECG STAT & Oxygen.');
      } else {
        setMedicines([
          { name: 'Tab. Paracetamol 650mg', dosage: '1 tab', timing: 'SOS', duration: '3 days', instruction: 'After food if pain' }
        ]);
        setClinicalNotes('Symptomatic OPD management. Review if symptoms persist.');
      }
      setFollowUpDays(3);
    }
    setIsPrescriptionSaved(false);
    setPatientCalledSuccess(false);
    setActivePopover(null);
  }, [activeCase?.id, activeCase?.prescription, isEmergency, subjective?.chiefComplaint?.term]);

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

  // Prescription Handlers
  const handleAddCommonMed = (med) => {
    if (!medicines.some((m) => m.name === med.name)) {
      setMedicines((prev) => [...prev, med]);
    }
  };

  const handleAddCustomMed = (e) => {
    e.preventDefault();
    if (!newMed.name.trim()) return;
    setMedicines((prev) => [...prev, { ...newMed }]);
    setNewMed({ name: '', dosage: '1 tab', timing: 'TDS (Thrice daily)', duration: '3 days', instruction: 'After food' });
  };

  const handleRemoveMed = (index) => {
    setMedicines((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSavePrescription = async () => {
    if (!activeCase?.id) return;
    await savePrescription(activeCase.id, {
      medicines,
      clinicalNotes,
      followUpDays
    });
    setIsPrescriptionSaved(true);
    setTimeout(() => setIsPrescriptionSaved(false), 3000);
  };

  const handleCallCurrentPatient = () => {
    if (!activeCase?.id) return;
    callPatient(activeCase, doctorName, 'OPD Room #3');
    setPatientCalledSuccess(true);
    setTimeout(() => setPatientCalledSuccess(false), 3500);
  };

  const handleSignAndCallNext = async () => {
    if (!activeCase?.id) return;
    // 1. Save prescription
    await savePrescription(activeCase.id, {
      medicines,
      clinicalNotes,
      followUpDays
    });

    // 2. Identify next waiting patient
    const currentIndex = cases.findIndex((c) => c.id === activeCase.id);
    const nextCase =
      cases.find((c, idx) => idx > currentIndex && c.intakeStatus !== 'ATTENDED') ||
      cases.find((c) => c.id !== activeCase.id && c.intakeStatus !== 'ATTENDED');

    // 3. Complete current consultation
    await completeConsultation(activeCase.id, nextCase?.id);

    // 4. Trigger chime and call next patient
    if (nextCase) {
      callPatient(nextCase, doctorName, 'OPD Room #3');
    }
  };

  const jsonPayload = activeCase ? JSON.stringify(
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
          ChiefComplaint: subjective?.chiefComplaint?.term || subjective?.chiefComplaint?.clinical,
          Duration: subjective?.duration,
          DurationCorrectionAudit: subjective?.durationBadge,
          Severity: subjective?.severity,
          AssociatedSymptoms: subjective?.associatedSymptoms?.map(
            (s) => `${s.term || s.clinical} [${s.hinglish}]`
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
      prescription: {
        medicines,
        clinicalNotes,
        followUpDays
      },
      auditHistory: auditFeed
    },
    null,
    2
  ) : '{}';

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard?.writeText(jsonPayload);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.warn('Clipboard copy failed:', err);
    }
  };

  // Auto-scroll inline transcript within container only (prevents window scrolling)
  useEffect(() => {
    if (!inlineTranscriptContainerRef.current) return;
    if (prevMessagesLengthRef.current === 0) {
      inlineTranscriptContainerRef.current.scrollTop = inlineTranscriptContainerRef.current.scrollHeight;
    } else if (messages.length > prevMessagesLengthRef.current) {
      inlineTranscriptContainerRef.current.scrollTo({
        top: inlineTranscriptContainerRef.current.scrollHeight,
        behavior: 'smooth'
      });
    }
    prevMessagesLengthRef.current = messages.length;
  }, [messages.length]);

  const handleCopyTranscript = async () => {
    if (!messages.length) return;
    const text = messages
      .map((m, idx) => {
        const sender = m.sender === 'patient' ? '[Patient / रोगी]' : '[VaniCare AI / सहायक]';
        return `${idx + 1}. ${sender}\n   Hindi: ${m.hi || ''}\n   English/Hinglish: ${m.en || m.hinglish || ''}`;
      })
      .join('\n\n');
    try {
      await navigator.clipboard?.writeText(text);
      setCopiedTranscript(true);
      setTimeout(() => setCopiedTranscript(false), 2000);
    } catch (err) {
      console.warn('Transcript clipboard copy failed:', err);
    }
  };

  const filteredMessages = messages.filter((m) => {
    if (!transcriptSearch.trim()) return true;
    const q = transcriptSearch.toLowerCase();
    return (
      (m.hi && m.hi.toLowerCase().includes(q)) ||
      (m.hinglish && m.hinglish.toLowerCase().includes(q)) ||
      (m.en && m.en.toLowerCase().includes(q)) ||
      (m.sender && m.sender.toLowerCase().includes(q))
    );
  });

  if (!activeCase) {
    return (
      <div className="min-h-screen bg-surface flex flex-col justify-between">
        <header className="bg-slate-900 text-white border-b border-slate-800 px-gutter-md md:px-gutter-xl py-3 shadow-md">
          <div className="max-w-7xl mx-auto flex items-center justify-between">
            <span className="font-headline text-title-md font-bold text-white">VaniCare OPD · {doctorName}</span>
            <button
              type="button"
              onClick={() => { logout(); if (onLogout) onLogout(); }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-800 border border-slate-700 text-slate-300 text-label-sm font-semibold"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Exit</span>
            </button>
          </div>
        </header>
        <main className="flex-1 flex flex-col items-center justify-center p-8 text-center gap-3">
          <Users className="w-12 h-12 text-outline" />
          <h2 className="font-headline text-title-lg font-bold text-on-surface">OPD Queue Empty</h2>
          <p className="text-body-sm text-on-surface-variant max-w-md">
            All patient records have been purged or no intake sessions are queued yet.
          </p>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface flex flex-col justify-between">
      {/* 1. Top Clinical Navigation & Physician Identity Bar (Slate Charcoal + Pure White + Emerald) */}
      <header className="bg-slate-900 text-white border-b border-slate-800 px-gutter-md md:px-gutter-xl py-3 shadow-md">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-gutter-md flex-wrap">
          <div className="flex items-center gap-gutter-md">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold shadow-xs">
                <Stethoscope className="w-5 h-5" />
              </div>
              <div>
                <span className="font-headline text-title-md font-bold text-white block leading-tight">
                  VaniCare OPD
                </span>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-400">
                  Clinician Workstation
                </span>
              </div>
            </div>

            <div className="hidden lg:block h-7 w-px bg-slate-700" />

            {/* Doctor Profile & NMC Badge */}
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-headline text-title-md font-bold text-white">
                {doctorName}
              </span>
              <span className="font-mono text-label-xs px-2.5 py-0.5 rounded-full bg-slate-800 text-emerald-300 border border-slate-700 font-semibold">
                NMC: {doctorReg}
              </span>
              <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-300 bg-emerald-500/20 border border-emerald-500/30 px-2 py-0.5 rounded-full">
                <ShieldCheck className="w-3 h-3 text-emerald-400" />
                Verified Doctor
              </span>
            </div>
          </div>

          <div className="flex items-center gap-gutter-sm">
            <div className="hidden md:flex items-center gap-2 text-label-sm text-slate-300 font-medium bg-slate-800 px-3 py-1.5 rounded-full border border-slate-700">
              <Clock className="w-3.5 h-3.5 text-emerald-400" />
              <span>OPD Room #3 · Session Active</span>
            </div>

            <button
              type="button"
              onClick={() => {
                logout();
                if (onLogout) onLogout();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-800 border border-slate-700 hover:bg-red-950/40 hover:border-red-500/40 text-slate-300 hover:text-red-400 text-label-sm font-semibold transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Exit</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Clinical Working Space */}
      <main className="max-w-7xl mx-auto w-full px-gutter-md md:px-gutter-xl py-gutter-lg flex-1 flex flex-col gap-gutter-lg">
        {/* 2. Patient Queue Selector Ribbon */}
        <div className="flex items-center gap-gutter-sm overflow-x-auto pb-1 scrollbar-none">
          <div className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 text-white font-label text-label-sm shrink-0 border border-slate-800 shadow-xs">
            <Users className="w-4 h-4 text-emerald-400" />
            <span className="font-bold">OPD Queue:</span>
          </div>

          {cases.map((c) => {
            const isSelected = c.id === activeCase.id;
            const isEmg = c.triage === 'emergency';
            const isUrg = c.triage === 'urgent';
            const isAttended = c.intakeStatus === 'ATTENDED' || c.queueBadge === 'COMPLETED';

            if (!activeCase) {
    return (
      <div className="min-h-screen bg-surface flex flex-col justify-between">
        <header className="bg-slate-900 text-white border-b border-slate-800 px-gutter-md md:px-gutter-xl py-3 shadow-md">
          <div className="max-w-7xl mx-auto flex items-center justify-between">
            <span className="font-headline text-title-md font-bold text-white">VaniCare OPD · {doctorName}</span>
            <button
              type="button"
              onClick={() => { logout(); if (onLogout) onLogout(); }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-800 border border-slate-700 text-slate-300 text-label-sm font-semibold"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Exit</span>
            </button>
          </div>
        </header>
        <main className="flex-1 flex flex-col items-center justify-center p-8 text-center gap-3">
          <Users className="w-12 h-12 text-outline" />
          <h2 className="font-headline text-title-lg font-bold text-on-surface">OPD Queue Empty</h2>
          <p className="text-body-sm text-on-surface-variant max-w-md">
            All patient records have been purged or no intake sessions are queued yet.
          </p>
        </main>
      </div>
    );
  }

  return (
              <button
                key={c.id}
                type="button"
                onClick={() => selectCase(c.id)}
                className={`flex items-center gap-2 px-3 py-2 rounded-xl font-label text-label-sm shrink-0 border transition-all ${
                  isSelected
                    ? 'bg-white border-2 border-emerald-600 text-slate-900 shadow-sm ring-2 ring-emerald-500/20 font-bold'
                    : isAttended
                    ? 'bg-slate-100 border-slate-200 text-slate-400 line-through hover:bg-slate-200/50'
                    : 'bg-white border border-slate-200 text-slate-800 hover:border-emerald-500 hover:bg-emerald-50/20'
                }`}
              >
                <span
                  className={`w-2.5 h-2.5 rounded-full ${
                    isEmg ? 'bg-emergency animate-ping' : isUrg ? 'bg-urgent' : isAttended ? 'bg-slate-400' : 'bg-emerald-600'
                  }`}
                />
                <span className="font-label text-label-md font-bold text-slate-900">
                  {c.token} · {c.name}
                </span>
                <span
                  className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                    isAttended
                      ? 'bg-slate-100 text-slate-400 no-underline'
                      : isEmg
                      ? 'bg-emergency-container text-on-emergency-container font-bold'
                      : isUrg
                      ? 'bg-urgent-container text-on-urgent-container font-bold'
                      : 'bg-emerald-100 text-emerald-800 font-bold'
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
                  isCompleted
                    ? 'bg-surface-container text-outline'
                    : isEmergency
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
            {/* Chime Call Button */}
            <button
              type="button"
              onClick={handleCallCurrentPatient}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border font-label text-label-md font-bold transition-all shadow-xs ${
                patientCalledSuccess
                  ? 'bg-routine text-on-routine border-routine'
                  : 'bg-primary-container border-primary/40 text-on-primary-container hover:bg-primary hover:text-on-primary'
              }`}
              title="Broadcasts patient chime announcement on kiosk"
            >
              <Volume2 className={`w-4 h-4 ${patientCalledSuccess ? 'animate-bounce' : ''}`} />
              <span>{patientCalledSuccess ? 'Calling Token on Kiosk...' : 'Call Patient Chime'}</span>
            </button>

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
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-on-primary font-label text-label-md font-bold hover:bg-on-primary-container transition-colors shadow-xs"
            >
              <Printer className="w-4 h-4" />
              <span>Print OPD Slip</span>
            </button>

            <button
              type="button"
              onClick={() => deleteSession(activeCase.id)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-container-lowest border border-error/30 text-error hover:bg-error-container/40 font-label text-label-md font-semibold transition-colors"
              title="Purge patient session from RAM & SQLite (DPDP Act 2023)"
            >
              <Trash2 className="w-4 h-4" />
              <span>Purge DPDP</span>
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

        {/* 5. Clinical Dashboard 2-Column Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
          {/* Left Column (65%): 4-Quadrant Clinical SOAP Card + Prescription Suite */}
          <div className="lg:col-span-8 flex flex-col gap-gutter-md">
            {/* The 4-Quadrant SOAP Note Card */}
            <article className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-gutter-lg md:p-gutter-xl shadow-2xs flex flex-col gap-gutter-lg">
              <div className="flex items-center justify-between border-b border-outline-variant pb-gutter-sm flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <ClipboardList className="w-5 h-5 text-primary" />
                  <h3 className="font-headline text-title-lg text-on-surface font-bold">
                    Structured Clinical SOAP Note
                  </h3>
                </div>
                <span className="font-mono text-label-xs text-outline bg-surface-container-low px-2 py-0.5 rounded border border-outline-variant">
                  ICD-10 / ABDM Standard
                </span>
              </div>

              {/* S — Subjective */}
              <div className="flex flex-col gap-gutter-sm">
                <div className="flex items-center justify-between">
                  <h4 className="font-label text-label-md text-primary uppercase tracking-wider font-bold">
                    S — Subjective
                  </h4>
                  <span className="text-body-sm text-outline italic">
                    Click green chip for Hindi verbatim quote
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                  {/* Chief Complaint Chip */}
                  <div className="relative bg-surface-container-low/60 rounded-xl p-gutter-md border border-outline-variant/60">
                    <span className="font-label text-label-sm text-on-surface-variant block mb-1">
                      Chief Complaint
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        subjective?.chiefComplaint && setActivePopover(activePopover === 'cc' ? null : 'cc')
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary-container text-on-primary-container font-headline text-title-sm font-bold border border-primary/30 hover:border-primary transition-all text-left"
                    >
                      <span>{subjective?.chiefComplaint?.term || subjective?.chiefComplaint?.clinical || 'Pending patient intake'}</span>
                      {subjective?.chiefComplaint && <Info className="w-3.5 h-3.5 shrink-0" />}
                    </button>

                    {activePopover === 'cc' && subjective?.chiefComplaint && (
                      <div className="absolute z-30 left-0 top-full mt-2 w-80 bg-surface-container-lowest border border-outline-variant rounded-xl p-gutter-md shadow-xl animate-bubble">
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-label text-label-xs uppercase font-bold text-primary">
                            Verbatim Patient Audio Quote
                          </span>
                          <button
                            type="button"
                            onClick={() => setActivePopover(null)}
                            className="text-on-surface-variant hover:text-on-surface"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        {(() => {
                          const hiQuote = subjective?.chiefComplaint?.verbatimHi || subjective?.chiefComplaint?.original || '';
                          const enQuote = subjective?.chiefComplaint?.verbatimEn || subjective?.chiefComplaint?.original || '';
                          return (
                            <>
                              <p className="font-devanagari text-devanagari-md font-medium text-on-surface mb-1 leading-relaxed">
                                &ldquo;{hiQuote}&rdquo;
                              </p>
                              {enQuote && enQuote !== hiQuote && (
                                <p className="font-body text-body-sm text-on-surface-variant italic mb-3">
                                  &ldquo;{enQuote}&rdquo;
                                </p>
                              )}
                            </>
                          );
                        })()}
                        <div className="flex items-center justify-between pt-2 border-t border-outline-variant text-label-sm text-outline">
                          <span>{subjective?.chiefComplaint?.confidence || '96% ASR confidence'}</span>
                          <button
                            type="button"
                            onClick={() =>
                              handlePlayOriginalAudio(
                                subjective?.chiefComplaint?.verbatimHi || subjective?.chiefComplaint?.original
                              )
                            }
                            className="inline-flex items-center gap-1 text-primary font-bold hover:underline"
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                            <span>Play Audio</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Duration & Audit Tag */}
                  <div className="bg-surface-container-low/60 rounded-xl p-gutter-md border border-outline-variant/60 flex flex-col justify-between">
                    <div>
                      <span className="font-label text-label-sm text-on-surface-variant block mb-1">
                        Duration
                      </span>
                      <span className="font-headline text-title-md font-bold text-on-surface">
                        {subjective?.duration}
                      </span>
                    </div>
                    {subjective?.durationBadge && (
                      <span className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-urgent bg-urgent-container px-2 py-0.5 rounded-full mt-2 w-fit">
                        <History className="w-3 h-3" />
                        {subjective?.durationBadge}
                      </span>
                    )}
                  </div>
                </div>

                {/* Associated Symptoms */}
                <div className="bg-surface-container-low/60 rounded-xl p-gutter-md border border-outline-variant/60">
                  <span className="font-label text-label-sm text-on-surface-variant block mb-2 font-medium">
                    Associated Symptoms & Clinical Observations
                  </span>
                  <div className="flex flex-wrap gap-gutter-sm">
                    {(!subjective?.associatedSymptoms || subjective.associatedSymptoms.length === 0) ? (
                      <span className="text-body-sm text-outline italic">None reported yet</span>
                    ) : (
                      subjective.associatedSymptoms.map((sym, idx) => (
                        <div key={idx} className="relative">
                          <button
                            type="button"
                            onClick={() =>
                              setActivePopover(
                                activePopover === `sym-${idx}` ? null : `sym-${idx}`
                              )
                            }
                            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-surface-container-lowest border border-outline-variant text-on-surface font-body text-body-sm font-semibold hover:border-primary/50 transition-colors"
                          >
                            <span>{sym.term || sym.clinical}</span>
                            {sym.hinglish && sym.hinglish.toLowerCase() !== (sym.term || sym.clinical || '').toLowerCase() && (
                              <span className="text-xs text-outline italic">
                                ({sym.hinglish})
                              </span>
                            )}
                            <Info className="w-3 h-3 text-primary shrink-0" />
                          </button>

                          {activePopover === `sym-${idx}` && (
                            <div className="absolute z-40 left-0 top-full mt-2 w-72 bg-surface-container-lowest border border-outline-variant rounded-xl p-gutter-md shadow-xl animate-bubble">
                              <div className="flex items-center justify-between mb-2">
                                <span className="font-label text-label-xs uppercase font-bold text-primary">
                                  Verbatim Quote
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setActivePopover(null)}
                                  className="text-on-surface-variant hover:text-on-surface"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                              {(() => {
                                const hiQuote = sym.verbatimHi || sym.original || sym.hinglish || '';
                                const enQuote = sym.verbatimEn || sym.original || '';
                                return (
                                  <>
                                    <p className="font-devanagari text-devanagari-md font-medium text-on-surface mb-1 leading-relaxed">
                                      &ldquo;{hiQuote}&rdquo;
                                    </p>
                                    {enQuote && enQuote !== hiQuote && (
                                      <p className="font-body text-body-sm text-on-surface-variant italic mb-2">
                                        &ldquo;{enQuote}&rdquo;
                                      </p>
                                    )}
                                  </>
                                );
                              })()}
                              <div className="flex items-center justify-between pt-2 border-t border-outline-variant text-label-sm text-outline">
                                <span>{sym.confidence || '95% ASR confidence'}</span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handlePlayOriginalAudio(sym.verbatimHi || sym.original || sym.hinglish)
                                  }
                                  className="inline-flex items-center gap-1 text-primary font-bold hover:underline"
                                >
                                  <Volume2 className="w-3.5 h-3.5" />
                                  <span>Play</span>
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Medications & Drug Allergies */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                  <div className="bg-surface-container-low/60 rounded-xl p-gutter-md border border-outline-variant/60">
                    <span className="font-label text-label-sm text-on-surface-variant block mb-1">
                      Reported Medications
                    </span>
                    <span className="font-body text-body-sm text-on-surface font-medium">
                      {subjective?.medications?.term || 'None reported'}
                    </span>
                  </div>
                  <div className="bg-surface-container-low/60 rounded-xl p-gutter-md border border-outline-variant/60">
                    <span className="font-label text-label-sm text-on-surface-variant block mb-1">
                      Known Drug Allergies
                    </span>
                    <span className="font-body text-body-sm text-on-surface font-medium">
                      {subjective?.allergies?.term || 'None reported'}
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
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <h4 className="font-label text-label-md text-primary uppercase tracking-wider font-bold whitespace-nowrap">
                      A — Assessment
                    </h4>
                    <span className="font-label text-label-xs px-2 py-0.5 rounded bg-surface-container text-outline font-bold whitespace-nowrap shrink-0">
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

            {/* 6. Physician Prescription (Rx) & Orders Suite */}
            <article className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-gutter-lg md:p-gutter-xl shadow-2xs flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between border-b border-outline-variant pb-gutter-sm gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-primary text-on-primary flex items-center justify-center font-bold text-lg font-serif shrink-0">
                    ℞
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-headline text-title-lg text-on-surface font-bold">
                      Physician Prescription & Clinical Orders
                    </h3>
                    <p className="font-body text-xs text-on-surface-variant">
                      Formulate digital prescriptions and clinical advice for pharmacy dispensing
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {isPrescriptionSaved && (
                    <span className="inline-flex items-center gap-1 text-routine font-bold text-label-sm bg-routine-container px-2.5 py-1 rounded-full animate-bubble whitespace-nowrap">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Saved in SQLite
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={handleSavePrescription}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-container-low border border-outline-variant hover:bg-surface-container font-label text-label-sm font-semibold transition-colors whitespace-nowrap"
                  >
                    Save Rx
                  </button>
                </div>
              </div>

              {/* Quick Add Common Indian OPD Medicines */}
              <div>
                <span className="font-label text-label-xs uppercase font-bold text-outline block mb-2">
                  Quick Add Common OPD Medicines:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {COMMON_OPD_MEDS.map((med, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => handleAddCommonMed(med)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-surface-container-low hover:bg-primary-container hover:text-on-primary-container text-xs font-semibold text-on-surface border border-outline-variant transition-colors"
                    >
                      <Plus className="w-3 h-3 text-primary" />
                      <span>{med.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Active Prescribed Medicines Table */}
              <div className="border border-outline-variant rounded-xl overflow-hidden">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-surface-container-low text-on-surface-variant uppercase font-bold text-[11px] border-b border-outline-variant">
                    <tr>
                      <th className="py-2.5 px-3">#</th>
                      <th className="py-2.5 px-3">Medicine Name</th>
                      <th className="py-2.5 px-3">Dosage</th>
                      <th className="py-2.5 px-3">Frequency</th>
                      <th className="py-2.5 px-3">Duration</th>
                      <th className="py-2.5 px-3">Instructions</th>
                      <th className="py-2.5 px-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant/60 font-body">
                    {medicines.length === 0 ? (
                      <tr>
                        <td colSpan="7" className="py-4 text-center text-outline italic">
                          No medicines added yet. Use quick-add chips above or add custom medicine below.
                        </td>
                      </tr>
                    ) : (
                      medicines.map((m, idx) => (
                        <tr key={idx} className="hover:bg-surface-container-low/40">
                          <td className="py-2.5 px-3 font-mono font-bold text-outline">{idx + 1}</td>
                          <td className="py-2.5 px-3 font-bold text-on-surface">{m.name}</td>
                          <td className="py-2.5 px-3">{m.dosage}</td>
                          <td className="py-2.5 px-3 font-semibold text-primary">{m.timing}</td>
                          <td className="py-2.5 px-3">{m.duration}</td>
                          <td className="py-2.5 px-3 text-on-surface-variant italic">{m.instruction}</td>
                          <td className="py-2.5 px-3 text-right">
                            <button
                              type="button"
                              onClick={() => handleRemoveMed(idx)}
                              className="text-error hover:opacity-80 p-1"
                              title="Remove Medicine"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Custom Add Medicine Inline Form */}
              <form
                onSubmit={handleAddCustomMed}
                className={`grid gap-2 bg-surface-container-low/50 p-2.5 rounded-xl border border-outline-variant ${
                  compact ? 'grid-cols-2 sm:grid-cols-12' : 'grid-cols-2 sm:grid-cols-12'
                }`}
              >
                <input
                  type="text"
                  placeholder="Medicine name (e.g. Tab. Azithromycin)"
                  value={newMed.name}
                  onChange={(e) => setNewMed({ ...newMed, name: e.target.value })}
                  className="col-span-2 sm:col-span-4 min-w-0 px-2.5 py-1.5 rounded-lg border border-outline-variant bg-surface-container-lowest text-xs text-on-surface focus:outline-primary"
                />
                <input
                  type="text"
                  placeholder="1 tab / 10ml"
                  value={newMed.dosage}
                  onChange={(e) => setNewMed({ ...newMed, dosage: e.target.value })}
                  className="sm:col-span-2 min-w-0 px-2 py-1.5 rounded-lg border border-outline-variant bg-surface-container-lowest text-xs text-on-surface focus:outline-primary"
                />
                <select
                  value={newMed.timing}
                  onChange={(e) => setNewMed({ ...newMed, timing: e.target.value })}
                  className="sm:col-span-3 min-w-0 px-2 py-1.5 rounded-lg border border-outline-variant bg-surface-container-lowest text-xs text-on-surface focus:outline-primary"
                >
                  <option value="OD (Once daily)">OD (Once daily)</option>
                  <option value="BD (Twice daily)">BD (Twice daily)</option>
                  <option value="TDS (Thrice daily)">TDS (Thrice daily)</option>
                  <option value="HS (Bedtime)">HS (Bedtime)</option>
                  <option value="SOS (If needed)">SOS (If needed)</option>
                  <option value="STAT (Immediately)">STAT (Immediately)</option>
                </select>
                <input
                  type="text"
                  placeholder="3 days"
                  value={newMed.duration}
                  onChange={(e) => setNewMed({ ...newMed, duration: e.target.value })}
                  className="sm:col-span-1 min-w-0 px-2 py-1.5 rounded-lg border border-outline-variant bg-surface-container-lowest text-xs text-on-surface focus:outline-primary"
                />
                <button
                  type="submit"
                  className="col-span-2 sm:col-span-2 inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg bg-primary text-on-primary font-bold text-xs hover:bg-on-primary-container transition-colors shadow-2xs whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5 shrink-0" />
                  <span>Add Rx</span>
                </button>
              </form>

              {/* Doctor Notes & Follow-Up Advice */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
                <div className="sm:col-span-2 flex flex-col gap-1">
                  <label className="font-label text-label-xs uppercase font-bold text-outline">
                    Clinical Advice / Doctor Notes (मरीज के लिए सलाह)
                  </label>
                  <textarea
                    rows="2"
                    value={clinicalNotes}
                    onChange={(e) => setClinicalNotes(e.target.value)}
                    placeholder="e.g. Plenty of fluids, avoid cold foods, light diet, rest."
                    className="w-full px-3 py-2 rounded-xl border border-outline-variant bg-surface-container-lowest text-xs text-on-surface focus:outline-primary leading-relaxed"
                  />
                </div>

                <div className="flex flex-col justify-between gap-1">
                  <div>
                    <label className="font-label text-label-xs uppercase font-bold text-outline block mb-1">
                      Follow-Up Timeline (पुनः परामर्श)
                    </label>
                    <select
                      value={followUpDays}
                      onChange={(e) => setFollowUpDays(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl border border-outline-variant bg-surface-container-lowest text-xs font-semibold text-on-surface focus:outline-primary"
                    >
                      <option value={2}>After 2 Days (48 Hours)</option>
                      <option value={3}>After 3 Days (Standard OPD)</option>
                      <option value={5}>After 5 Days (Post-Antibiotic)</option>
                      <option value={7}>After 1 Week</option>
                      <option value={0}>SOS Only (If warning signs appear)</option>
                    </select>
                  </div>

                  {/* Sign & Call Next Patient Button */}
                  <button
                    type="button"
                    onClick={handleSignAndCallNext}
                    className="w-full py-2.5 px-3 rounded-xl bg-routine text-on-routine font-label text-label-sm font-bold hover:opacity-95 active:scale-98 transition-all shadow-sm flex items-center justify-center gap-2"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Sign & Call Next Patient</span>
                  </button>
                </div>
              </div>
            </article>
          </div>

          {/* Right Column (35%): Audit Feed & Live Voice Transcript Drawer */}
          <div className="lg:col-span-4 flex flex-col gap-gutter-md">
            {/* Self-Correction Audit Feed */}
            <section className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-gutter-md shadow-2xs">
              <div className="flex items-center justify-between mb-gutter-sm pb-1 border-b border-outline-variant/60">
                <h3 className="font-label text-label-md text-on-surface font-bold flex items-center gap-1.5">
                  <History className="w-4 h-4 text-primary" />
                  <span>Clinical Audit Feed</span>
                </h3>
                <span className="font-mono text-label-xs bg-surface-container text-outline px-2 py-0.5 rounded">
                  {auditFeed.length} Diffs
                </span>
              </div>

              <div className="flex flex-col gap-gutter-sm max-h-56 overflow-y-auto pr-1">
                {auditFeed.map((a) => (
                  <div
                    key={a.id}
                    className="p-2.5 rounded-xl bg-surface-container-low/60 border border-outline-variant/60 text-xs flex flex-col gap-0.5"
                  >
                    <div className="flex items-center justify-between font-mono text-[10px] text-outline">
                      <span className="font-bold text-on-surface">{a.field}</span>
                      <span>{a.time}</span>
                    </div>
                    <p className="font-semibold text-primary">{a.change}</p>
                    <p className="text-on-surface-variant italic mt-0.5">{a.reason}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* Live Patient Voice Transcript Drawer / Box */}
            <section className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-gutter-md shadow-2xs flex-1 flex flex-col">
              <div className="flex items-center justify-between mb-gutter-sm pb-1.5 border-b border-outline-variant/60 flex-wrap gap-2">
                <div className="flex items-center gap-1.5">
                  <MessageSquare className="w-4 h-4 text-secondary" />
                  <h3 className="font-label text-label-md text-on-surface font-bold">
                    Patient Spoken Transcript
                  </h3>
                  <span className="font-mono text-[11px] bg-secondary-container/50 text-secondary px-2 py-0.5 rounded-full font-bold">
                    {messages.length}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] text-outline font-mono hidden sm:inline">Bilingual</span>
                  <button
                    type="button"
                    onClick={() => setShowTranscriptDrawer(true)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-surface-container hover:bg-primary hover:text-on-primary transition-all text-on-surface shadow-2xs cursor-pointer"
                    title="Open Full Screen Transcript / सम्पूर्ण ट्रांसक्रिप्ट देखें"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                    <span>Full View</span>
                  </button>
                </div>
              </div>

              {messages.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center p-6 text-center text-on-surface-variant min-h-[240px]">
                  <MessageSquare className="w-8 h-8 text-outline/40 mb-2" />
                  <p className="text-xs font-semibold text-on-surface">No voice interactions recorded yet.</p>
                  <p className="text-[11px] text-outline mt-0.5">Spoken patient audio streams here in real time.</p>
                </div>
              ) : (
                <div
                  ref={inlineTranscriptContainerRef}
                  className="flex flex-col gap-2.5 min-h-[300px] max-h-[500px] overflow-y-auto pr-1"
                >
                  {messages.map((m, idx) => {
                    const isPatient = m.sender === 'patient';
                    const formattedTs = formatMessageTime(m.timestamp);
                    const subText = m.en || m.hinglish;
                    const showSubText = subText && subText.trim() !== (m.hi || '').trim();
                    return (
                      <div
                        key={m.id || idx}
                        className={`p-3 rounded-xl border text-sm transition-all ${
                          isPatient
                            ? 'bg-patient-bubble border-primary/25 text-on-patient-bubble shadow-2xs'
                            : 'bg-surface-container-low border-outline-variant text-on-surface'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1 text-[11px]">
                          <span className={`font-bold flex items-center gap-1.5 whitespace-nowrap ${isPatient ? 'text-primary' : 'text-secondary'}`}>
                            {isPatient ? <User className="w-3.5 h-3.5 shrink-0" /> : <Bot className="w-3.5 h-3.5 shrink-0" />}
                            <span>{isPatient ? 'रोगी (Patient)' : 'VaniCare AI'}</span>
                          </span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {formattedTs && <span className="text-[10px] text-outline font-mono whitespace-nowrap">{formattedTs}</span>}
                            <button
                              type="button"
                              onClick={() => speechService.speak(m.hi || m.hinglish || m.en, 'hi-IN')}
                              className="p-1 rounded-md text-on-surface-variant hover:text-primary hover:bg-surface-container transition-colors cursor-pointer"
                              title="Listen to utterance"
                            >
                              <Volume2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        <p className="font-devanagari font-medium text-xs md:text-sm text-on-surface leading-relaxed break-words">
                          {m.hi}
                        </p>
                        {showSubText && (
                          <p className="font-body text-xs text-on-surface-variant italic mt-1 border-t border-outline-variant/30 pt-1 break-words">
                            {subText}
                          </p>
                        )}
                      </div>
                    );
                  })}
                  <div ref={inlineTranscriptEndRef} />
                </div>
              )}
            </section>
          </div>
        </div>
      </main>

      {/* Footer Safety Disclaimer (Slate Charcoal Framing) */}
      <footer className="bg-slate-900 border-t border-slate-800 px-gutter-md py-3 text-center text-slate-300 text-body-sm flex items-center justify-between max-w-7xl mx-auto w-full flex-wrap gap-2 shadow-xs">
        <p className="flex items-center gap-1.5 text-slate-300">
          <Stethoscope className="w-4 h-4 text-emerald-400" />
          <span>Intake support only. The attending doctor makes all diagnostic and therapeutic decisions.</span>
        </p>
        <span className="font-mono text-xs text-slate-400">
          DPDP Act 2023 Ephemeral Memory Compliant
        </span>
      </footer>

      {/* Modals for JSON and Print */}
      {modalMode === 'json' && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-on-surface/50 backdrop-blur-xs flex items-center justify-center p-gutter-sm md:p-gutter-lg animate-bubble"
        >
          <div className="bg-surface-container-lowest border border-outline-variant rounded-2xl max-w-3xl w-full p-gutter-lg md:p-gutter-xl shadow-2xl flex flex-col gap-gutter-md max-h-[92vh]">
            <div className="flex items-center justify-between pb-2 border-b border-outline-variant print:hidden">
              <h3 className="font-headline text-title-lg text-on-surface font-bold">
                Clinical JSON (ABDM / FHIR Standard)
              </h3>
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="w-8 h-8 rounded-full bg-surface-container-low flex items-center justify-center hover:bg-surface-container cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col gap-3">
              <pre className="bg-surface-container-low border border-outline-variant rounded-xl p-gutter-md text-xs font-mono overflow-x-auto max-h-96 text-on-surface leading-relaxed">
                {jsonPayload}
              </pre>
              <div className="flex items-center justify-between">
                <span className="text-body-sm text-on-surface-variant">
                  Ready for EHR / ABDM Hospital Information System write-back
                </span>
                <button
                  type="button"
                  onClick={handleCopyJson}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-on-primary font-label text-label-md font-bold hover:bg-on-primary-container transition-colors shadow-xs cursor-pointer"
                >
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  <span>{copied ? 'Copied!' : 'Copy JSON'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* OPD Slip Modal */}
      <OpdSlipModal
        isOpen={modalMode === 'print'}
        onClose={() => setModalMode(null)}
        patientCase={activeCase}
        doctorName={doctorName}
        doctorReg={doctorReg}
        doctorCouncil={doctorCouncil}
        prescription={{
          medicines,
          clinicalNotes,
          followUpDays
        }}
        isPatientView={false}
      />

      {/* 4. Full Patient Spoken Transcript Modal */}
      {showTranscriptDrawer && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 md:p-6 animate-bubble"
        >
          <div className="bg-surface-container-lowest border border-outline-variant rounded-2xl max-w-4xl w-full p-4 md:p-6 shadow-2xl flex flex-col gap-4 max-h-[92vh]">
            {/* Modal Header */}
            <div className="flex items-start justify-between pb-3 border-b border-outline-variant gap-3 flex-wrap">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-secondary-container text-secondary flex items-center justify-center font-bold">
                  <MessageSquare className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-headline text-title-lg text-on-surface font-bold">
                      Patient Spoken Voice Transcript
                    </h3>
                    <span className="font-devanagari text-label-sm text-secondary font-semibold bg-secondary-container/40 px-2.5 py-0.5 rounded-full">
                      सम्पूर्ण वॉयस वार्तालाप ({filteredMessages.length})
                    </span>
                  </div>
                  <p className="font-body text-body-sm text-on-surface-variant mt-0.5">
                    {activeCase?.token} · {activeCase?.name} ({activeCase?.ageSex}) · Chief Complaint: <strong className="text-on-surface">{subjective?.chiefComplaint?.term || subjective?.chiefComplaint?.clinical || 'None'}</strong>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyTranscript}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-outline-variant hover:bg-surface-container text-xs font-label font-bold text-on-surface transition-colors shadow-2xs cursor-pointer"
                  title="Copy complete transcript to clipboard"
                >
                  {copiedTranscript ? <Check className="w-3.5 h-3.5 text-routine" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedTranscript ? 'Copied!' : 'Copy Transcript'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowTranscriptDrawer(false)}
                  className="w-9 h-9 rounded-full bg-surface-container-low flex items-center justify-center hover:bg-surface-container text-on-surface transition-colors cursor-pointer"
                  title="Close transcript"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Filter / Search Bar */}
            <div className="flex items-center gap-2 bg-surface-container-low px-3 py-2 rounded-xl border border-outline-variant">
              <Search className="w-4 h-4 text-outline" />
              <input
                type="text"
                placeholder="Search dialogue words (e.g., headache, fever, बुखार, दर्द, allergy)..."
                value={transcriptSearch}
                onChange={(e) => setTranscriptSearch(e.target.value)}
                className="bg-transparent text-sm w-full outline-none text-on-surface placeholder:text-outline"
              />
              {transcriptSearch && (
                <button
                  type="button"
                  onClick={() => setTranscriptSearch('')}
                  className="text-xs text-outline hover:text-on-surface font-semibold px-1 cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>

            {/* Modal Body: Scrollable Dialogue turns */}
            <div className="flex-1 overflow-y-auto pr-2 space-y-3 min-h-[300px] max-h-[60vh]">
              {filteredMessages.length === 0 ? (
                <div className="flex flex-col items-center justify-center p-12 text-center text-on-surface-variant">
                  <MessageSquare className="w-12 h-12 text-outline/40 mb-3" />
                  <p className="text-sm font-semibold">
                    {transcriptSearch ? `No matches found for "${transcriptSearch}"` : 'No spoken messages recorded yet.'}
                  </p>
                  <p className="text-xs text-outline mt-1">
                    Conversations between patient and VaniCare voice assistant will appear here.
                  </p>
                </div>
              ) : (
                filteredMessages.map((m, idx) => {
                  const isPatient = m.sender === 'patient';
                  const formattedTs = formatMessageTime(m.timestamp);
                  const subText = m.en || m.hinglish;
                  const showSubText = subText && subText.trim() !== (m.hi || '').trim();
                  return (
                    <div
                      key={m.id || idx}
                      className={`p-4 rounded-2xl border transition-all ${
                        isPatient
                          ? 'bg-patient-bubble border-primary/25 text-on-patient-bubble shadow-xs'
                          : 'bg-surface-container-low border-outline-variant text-on-surface shadow-2xs'
                      }`}
                    >
                      <div className="flex items-center justify-between pb-1.5 mb-2 border-b border-outline-variant/30 text-xs">
                        <div className="flex items-center gap-2">
                          <span
                            className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs ${
                              isPatient ? 'bg-primary text-on-primary' : 'bg-secondary text-on-secondary'
                            }`}
                          >
                            {isPatient ? <User className="w-3.5 h-3.5" /> : <Bot className="w-3.5 h-3.5" />}
                          </span>
                          <span className={`font-bold font-label ${isPatient ? 'text-primary' : 'text-secondary'}`}>
                            {isPatient ? 'Patient (रोगी)' : 'VaniCare Clinical AI'}
                          </span>
                          <span className="font-mono text-[10px] text-outline px-1.5 py-0.5 rounded bg-surface-container">
                            Turn #{idx + 1}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          {formattedTs && <span className="font-mono text-[11px] text-outline">{formattedTs}</span>}
                          <button
                            type="button"
                            onClick={() => speechService.speak(m.hi || m.hinglish || m.en, 'hi-IN')}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-semibold bg-surface-container hover:bg-primary hover:text-on-primary transition-all text-on-surface shadow-2xs cursor-pointer"
                            title="Play voice audio playback"
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                            <span>Listen</span>
                          </button>
                        </div>
                      </div>

                      {/* Devanagari Hindi Text */}
                      <div className="text-sm md:text-base font-devanagari font-medium text-on-surface leading-relaxed break-words">
                        {m.hi}
                      </div>

                      {/* English / Hinglish Text */}
                      {showSubText && (
                        <div className="font-body text-xs md:text-sm text-on-surface-variant italic mt-2 pt-2 border-t border-outline-variant/30 flex items-start gap-1.5 break-words">
                          <span className="font-mono text-[10px] uppercase font-bold text-outline not-italic">EN / Hinglish:</span>
                          <span>{subText}</span>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-between pt-3 border-t border-outline-variant flex-wrap gap-2 text-xs">
              <span className="text-outline font-medium flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>DPDP Act 2023 Ephemeral Memory Compliant · Dual-channel Hindi/English verification logs</span>
              </span>
              <button
                type="button"
                onClick={() => setShowTranscriptDrawer(false)}
                className="px-4 py-2 rounded-xl bg-surface-container-high hover:bg-surface-container-highest text-on-surface font-label font-bold transition-colors cursor-pointer"
              >
                Close View
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
