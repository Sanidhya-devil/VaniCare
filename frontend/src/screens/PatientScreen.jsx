import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Mic,
  MicOff,
  Volume2,
  Check,
  X,
  Thermometer,
  Brain,
  Wind,
  RotateCcw,
  Activity,
  Droplets,
  BatteryLow,
  HeartPulse,
  LogOut,
  Globe,
  ShieldCheck,
  Loader2,
  User,
  Bot,
  AlertTriangle
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useSession } from '../context/SessionContext.jsx';
import { audioVisualizer } from '../utils/audio.js';
import { speechService } from '../utils/speech.js';
import { generateReadBackSummary } from '../utils/summary.js';

export const PATIENT_SYMPTOMS = [
  { id: 'haath_dard', hi: 'हाथ में दर्द', en: 'Hand Pain', clinical: 'Hand Pain / Arthralgia', icon: Activity },
  { id: 'bukhar', hi: 'बुखार', en: 'Bukhar', clinical: 'Fever', icon: Thermometer },
  { id: 'sar_dard', hi: 'सर दर्द', en: 'Sar Dard', clinical: 'Headache', icon: Brain },
  { id: 'khaansi', hi: 'खांसी', en: 'Khaansi', clinical: 'Cough', icon: Wind },
  { id: 'chakkar', hi: 'चक्कर', en: 'Chakkar', clinical: 'Dizziness', icon: RotateCcw },
  { id: 'pet_dard', hi: 'पेट दर्द', en: 'Pet Dard', clinical: 'Abdominal Pain', icon: Activity },
  { id: 'kamar_dard', hi: 'कमर दर्द', en: 'Back Pain', clinical: 'Back Pain', icon: Activity },
  { id: 'pair_dard', hi: 'पैर दर्द', en: 'Leg Pain', clinical: 'Leg Pain', icon: Activity },
  { id: 'ulti', hi: 'उल्टी', en: 'Ulti', clinical: 'Vomiting', icon: Droplets },
  { id: 'kamzori', hi: 'कमजोरी', en: 'Kamzori', clinical: 'Weakness', icon: BatteryLow },
  { id: 'saans', hi: 'सांस में दिक्कत', en: 'Saans Dikkat', clinical: 'Dyspnea', icon: HeartPulse }
];

export default function PatientScreen({ onLogout }) {
  const { currentUser, logout } = useAuth();
  const {
    activeCase,
    readBackStatus,
    selectedTiles,
    wsConnected,
    calledPatient,
    clearCalledPatient,
    startNewPatientSession,
    processPatientUtterance,
    handleReadBackConfirmation,
    handleSymptomTileSelection
  } = useSession();

  const [voiceState, setVoiceState] = useState('idle'); // 'idle' | 'listening' | 'processing' | 'speaking'
  const [langPref, setLangPref] = useState('hi'); // 'hi' | 'hinglish'
  const [frequencyData, setFrequencyData] = useState(null);
  const [liveInterim, setLiveInterim] = useState('');
  const [speechError, setSpeechError] = useState(null);
  const canvasRef = useRef(null);
  const chatBottomRef = useRef(null);

  // Subscribe to TTS speaking status from speechService
  useEffect(() => {
    const unsubscribe = speechService.subscribeSpeakingState((isSpeaking) => {
      if (isSpeaking) {
        setVoiceState('speaking');
        setLiveInterim('');
      } else {
        setVoiceState((prev) => (prev === 'speaking' ? 'idle' : prev));
      }
    });
    return () => {
      unsubscribe();
      speechService.stop();
      audioVisualizer.stop();
      speechService.stopSpeaking();
    };
  }, []);

  // Auto-scroll chat
  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeCase?.messages]);

  // Patient Next-Call Audio Chime & Announcement
  useEffect(() => {
    if (calledPatient) {
      const isTarget =
        calledPatient.token === activeCase?.token ||
        currentUser?.token === calledPatient.token ||
        calledPatient.caseId === activeCase?.id;

      if (isTarget) {
        const text = `टोकन नंबर ${calledPatient.token}, कृपया ${calledPatient.room} में डॉक्टर ${calledPatient.doctor} के पास आएं।`;
        speechService.speak(text, 'hi-IN');
      }
    }
  }, [calledPatient, activeCase?.token, activeCase?.id, currentUser?.token]);

  // Audio waveform animation loop
  useEffect(() => {
    let animId;
    const updateFreq = () => {
      const data = audioVisualizer.getFrequencyData();
      if (data) {
        setFrequencyData(new Uint8Array(data));
      }
      animId = requestAnimationFrame(updateFreq);
    };
    animId = requestAnimationFrame(updateFreq);
    return () => cancelAnimationFrame(animId);
  }, []);

  // Canvas visualizer draw loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animId;
    let phase = 0;

    const draw = () => {
      const width = canvas.width;
      const height = canvas.height;
      ctx.clearRect(0, 0, width, height);

      const bars = 32;
      const barWidth = 4;
      const gap = (width - bars * barWidth) / (bars - 1);
      const hasLiveData = frequencyData && frequencyData.length > 0 && voiceState === 'listening';

      for (let i = 0; i < bars; i++) {
        let amp = 4;
        if (hasLiveData) {
          const bin = frequencyData[i] || 0;
          amp = Math.max(4, (bin / 255) * 40);
        } else if (voiceState === 'listening') {
          amp = 8 + Math.abs(Math.sin(phase * 1.5 + i * 0.4)) * 24;
        } else if (voiceState === 'processing') {
          amp = 6 + Math.abs(Math.cos(phase * 2.2 + i * 0.6)) * 14;
        } else if (voiceState === 'speaking') {
          amp = 8 + Math.abs(Math.sin(phase * 1.8 + i * 0.5)) * 18;
        } else {
          amp = 4 + Math.abs(Math.sin(phase * 0.4 + i * 0.3)) * 4;
        }

        const x = i * (barWidth + gap);
        const y = (height - amp) / 2;

        if (voiceState === 'listening') {
          ctx.fillStyle = i % 2 === 0 ? '#059669' : '#10B981';
        } else if (voiceState === 'processing') {
          ctx.fillStyle = '#D97706';
        } else if (voiceState === 'speaking') {
          ctx.fillStyle = '#047857';
        } else {
          ctx.fillStyle = '#D4E7DC';
        }

        ctx.beginPath();
        if (ctx.roundRect) {
          ctx.roundRect(x, y, barWidth, amp, 2);
        } else {
          ctx.rect(x, y, barWidth, amp);
        }
        ctx.fill();
      }

      phase += 0.08;
      animId = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animId);
  }, [voiceState, frequencyData]);

  const handleToggleMic = async () => {
    setSpeechError(null);

    if (voiceState === 'idle') {
      setVoiceState('listening');
      setLiveInterim('');

      await audioVisualizer.start();

      const started = speechService.start(
        async ({ final, interim }) => {
          if (interim) {
            setLiveInterim(interim);
          }

          if (final) {
            // Immediate mic shutdown to prevent trailing words, echo, and background chatter
            speechService.stop();
            audioVisualizer.stop();
            setLiveInterim('');
            setVoiceState('processing');

            try {
              await processPatientUtterance(activeCase?.id, final);
            } catch (err) {
              console.error('Error processing utterance:', err);
            } finally {
              setVoiceState((prev) => (prev === 'processing' ? 'idle' : prev));
            }
          }
        },
        (err) => {
          console.warn('Speech error received:', err);
          speechService.stop();
          audioVisualizer.stop();
          setLiveInterim('');
          setVoiceState('idle');
          if (err?.code !== 'aborted') {
            setSpeechError(err?.message || 'माइक में कोई आवाज़ सुनाई नहीं दी। कृपया फिर से बोलें।');
          }
        },
        () => {
          audioVisualizer.stop();
          setLiveInterim('');
          setVoiceState((prev) => (prev === 'listening' ? 'idle' : prev));
        }
      );

      if (!started) {
        audioVisualizer.stop();
        setVoiceState('idle');
      }
    } else if (voiceState === 'speaking') {
      speechService.stopSpeaking();
      setVoiceState('idle');
    } else {
      speechService.stop();
      audioVisualizer.stop();
      setLiveInterim('');
      setVoiceState('idle');
    }
  };

  const handlePlayAudio = (text) => {
    setVoiceState('speaking');
    speechService.speak(
      text,
      langPref === 'hi' ? 'hi-IN' : 'en-IN',
      () => setVoiceState('speaking'),
      () => setVoiceState('idle')
    );
  };

  const handleConfirmReadBack = (confirmed) => {
    if (confirmed && readBackStatus === 'confirmed') return;
    handleReadBackConfirmation(confirmed);
  };

  const handleSelectSymptom = (sym) => {
    handleSymptomTileSelection(sym);
  };

  const currentStep = readBackStatus === 'confirmed' ? 3 : (activeCase?.messages?.length > 1 ? 2 : 1);

  const patientName = currentUser?.name || activeCase?.name || 'मरीज़';
  const patientToken = currentUser?.token || activeCase?.token || 'OPD #104';
  const patientMobile = currentUser?.mobile || activeCase?.mobile || '+91 98765 43210';
  const assignedDoctor = currentUser?.assignedDoctor || 'Dr. Rajesh Mehta';
  const assignedRoom = currentUser?.assignedRoom || 'OPD Room #3';

  // Live dynamic read-back confirmation summary generated from current SOAP fields
  const dynamicSummary = useMemo(() => {
    return generateReadBackSummary(activeCase?.soap, patientName) || activeCase?.readBackText;
  }, [activeCase?.soap, patientName, activeCase?.readBackText]);

  return (
    <div className="min-h-screen bg-surface flex flex-col justify-between">
      {/* 1. Top Personalized Patient Navigation Bar */}
      <header className="bg-surface-container-lowest border-b-2 border-primary/20 px-gutter-md md:px-gutter-xl py-3 shadow-2xs">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-gutter-md flex-wrap">
          {/* Brand + Active Patient Badge */}
          <div className="flex items-center gap-gutter-md">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-xl bg-primary text-on-primary flex items-center justify-center font-bold shadow-xs">
                V
              </div>
              <div>
                <span className="font-headline text-title-md font-bold text-on-surface block leading-tight">
                  VaniCare
                </span>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-primary">
                  Patient Kiosk
                </span>
              </div>
            </div>

            <div className="hidden sm:block h-7 w-px bg-outline-variant" />

            <div className="flex items-center gap-2 bg-surface-container-low px-3 py-1 rounded-full border border-outline-variant">
              <User className="w-3.5 h-3.5 text-primary" />
              <span className="font-label text-label-md font-bold text-on-surface">
                {patientName}
              </span>
              <span className="font-mono text-label-sm px-1.5 py-0.2 rounded bg-primary-container text-on-primary-container font-semibold">
                {patientToken}
              </span>
            </div>
          </div>

          {/* Assigned Doctor + AI Status + Language & Logout */}
          <div className="flex items-center gap-gutter-sm">
            <div className="hidden md:flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-container-low border border-outline-variant text-label-sm text-on-surface-variant">
              <span className="w-2 h-2 rounded-full bg-listening-emerald" />
              <span>Assigned: <strong className="text-on-surface">{assignedDoctor}</strong> ({assignedRoom})</span>
            </div>

            <div
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-container-low border border-outline-variant text-label-sm font-semibold"
              title={wsConnected ? 'Backend AI WebSocket is connected' : 'Running on built-in offline clinical engine'}
            >
              <span className={`w-2 h-2 rounded-full ${wsConnected ? 'bg-listening-emerald animate-pulse' : 'bg-primary'}`} />
              <span className="text-on-surface-variant text-[11px]">
                {wsConnected ? 'AI Live' : 'AI Offline'}
              </span>
            </div>

            <button
              type="button"
              onClick={() => startNewPatientSession({ name: patientName, mobile: patientMobile })}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary/10 hover:bg-primary/20 text-primary border border-primary/30 text-label-sm font-semibold transition-colors"
              title="Start a fresh patient intake session"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>नई पर्ची (New Intake)</span>
            </button>

            <button
              type="button"
              onClick={() => setLangPref((p) => (p === 'hi' ? 'hinglish' : 'hi'))}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface-container-low border border-outline-variant hover:border-primary/50 text-label-sm font-semibold transition-colors"
            >
              <Globe className="w-3.5 h-3.5 text-primary" />
              <span>{langPref === 'hi' ? 'हिंदी' : 'Hinglish'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                logout();
                if (onLogout) onLogout();
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-surface-container-low hover:bg-error-container/40 text-on-surface-variant hover:text-error border border-outline-variant text-label-sm transition-colors"
              title="End Patient Session"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">लॉग आउट</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="max-w-4xl w-full mx-auto p-gutter-md md:p-gutter-lg flex flex-col gap-gutter-lg flex-1">
        {/* Next Patient Call Hospital Chime Alert Banner */}
        {calledPatient &&
          (calledPatient.token === activeCase.token ||
            currentUser?.token === calledPatient.token ||
            calledPatient.caseId === activeCase.id) && (
            <div className="bg-routine text-on-routine p-4 rounded-2xl shadow-lg border-2 border-white/40 flex items-center justify-between gap-3 animate-bounce">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center shrink-0">
                  <Volume2 className="w-6 h-6 animate-pulse text-white" />
                </div>
                <div>
                  <p className="font-devanagari text-title-md font-bold text-white">
                    टोकन {calledPatient.token} — डॉक्टर साहब आपको बुला रहे हैं!
                  </p>
                  <p className="font-body text-body-sm text-white/90 font-medium">
                    Please proceed to <strong>{calledPatient.room}</strong> ({calledPatient.doctor})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={clearCalledPatient}
                className="px-4 py-2 rounded-xl bg-white text-routine font-bold text-xs hover:bg-white/90 shadow-xs shrink-0"
              >
                समझ गया (OK)
              </button>
            </div>
          )}

        {/* 2. Consultation Progress Stepper */}
        <div className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-gutter-md shadow-2xs">
          <div className="grid grid-cols-3 gap-gutter-sm text-center">
            <div
              className={`flex flex-col items-center gap-1 py-1.5 rounded-xl transition-all ${
                currentStep === 1
                  ? 'bg-primary-container text-on-primary-container font-bold shadow-2xs'
                  : 'text-on-surface-variant opacity-80'
              }`}
            >
              <span className="w-6 h-6 rounded-full bg-primary text-on-primary flex items-center justify-center font-bold text-xs">
                1
              </span>
              <span className="font-devanagari text-label-sm">तकलीफ़ बताएं (Intake)</span>
            </div>

            <div
              className={`flex flex-col items-center gap-1 py-1.5 rounded-xl transition-all ${
                currentStep === 2
                  ? 'bg-primary-container text-on-primary-container font-bold shadow-2xs'
                  : 'text-on-surface-variant opacity-80'
              }`}
            >
              <span
                className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs ${
                  currentStep >= 2
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-container text-on-surface-variant'
                }`}
              >
                2
              </span>
              <span className="font-devanagari text-label-sm">पुष्टि करें (Verify)</span>
            </div>

            <div
              className={`flex flex-col items-center gap-1 py-1.5 rounded-xl transition-all ${
                currentStep === 3
                  ? 'bg-routine-container text-on-routine-container font-bold shadow-2xs'
                  : 'text-on-surface-variant opacity-80'
              }`}
            >
              <span
                className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs ${
                  currentStep === 3
                    ? 'bg-routine text-on-routine'
                    : 'bg-surface-container text-on-surface-variant'
                }`}
              >
                3
              </span>
              <span className="font-devanagari text-label-sm">डॉक्टर को भेजा गया</span>
            </div>
          </div>
        </div>

        {/* 3. Hero Voice Ingestion Centerpiece */}
        <div className="bg-surface-container-lowest border-2 border-primary/25 rounded-3xl p-gutter-xl shadow-sm flex flex-col items-center gap-gutter-md bg-gradient-to-b from-white via-white to-primary-container/20">
          {/* 96px Pulsing Mic Button */}
          <div className="relative flex items-center justify-center w-32 h-32">
            {voiceState === 'listening' && (
              <>
                <span className="absolute inset-0 rounded-full bg-listening-sky/30 animate-mic-listening" />
                <span className="absolute inset-3 rounded-full bg-listening-emerald/30 animate-ping" />
              </>
            )}
            {voiceState === 'processing' && (
              <span className="absolute inset-1 rounded-full bg-processing-amber/30 animate-pulse" />
            )}
            {voiceState === 'speaking' && (
              <span className="absolute inset-2 rounded-full bg-primary/30 animate-ping" />
            )}

            <button
              type="button"
              onClick={handleToggleMic}
              aria-label={
                voiceState === 'listening'
                  ? 'Stop listening'
                  : voiceState === 'speaking'
                  ? 'Stop AI voice'
                  : 'Start speaking'
              }
              className={`relative z-10 w-24 h-24 rounded-full flex items-center justify-center text-on-primary shadow-xl transition-transform duration-state-change hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/40 ${
                voiceState === 'listening'
                  ? 'bg-listening-emerald hover:bg-secondary'
                  : voiceState === 'processing'
                  ? 'bg-processing-amber'
                  : voiceState === 'speaking'
                  ? 'bg-primary hover:bg-primary/90'
                  : 'bg-primary hover:bg-on-primary-container'
              }`}
            >
              {voiceState === 'processing' ? (
                <Loader2 className="w-10 h-10 animate-spin" />
              ) : voiceState === 'speaking' ? (
                <Volume2 className="w-10 h-10 animate-pulse" />
              ) : voiceState === 'listening' ? (
                <Mic className="w-10 h-10" />
              ) : (
                <MicOff className="w-10 h-10 opacity-90" />
              )}
            </button>
          </div>

          {/* Dynamic Guidance text */}
          <div className="text-center">
            <p className="font-devanagari text-title-lg text-on-surface font-bold">
              {voiceState === 'listening'
                ? 'सुन रही हूँ... अपनी तकलीफ़ आराम से बताइए।'
                : voiceState === 'processing'
                ? 'समझ रही हूँ... कृपया थोड़ा इंतज़ार करें।'
                : voiceState === 'speaking'
                ? 'बोल रही हूँ... (रोकने के लिए माइक दबाएं)'
                : 'माइक बटन दबाएं और बोलना शुरू करें।'}
            </p>
            <p className="font-body text-body-sm text-on-surface-variant mt-0.5">
              {voiceState === 'listening'
                ? 'बोलना पूरा होते ही माइक अपने आप बंद हो जाएगा'
                : voiceState === 'processing'
                ? 'Processing clinical speech & red flags...'
                : voiceState === 'speaking'
                ? 'AI speaking response... tap to interrupt'
                : 'Tap large button or use symptom touch tiles below'}
            </p>
          </div>

          {/* Real-time Interim Live Preview */}
          {voiceState === 'listening' && liveInterim && (
            <div className="w-full max-w-sm bg-listening-sky/10 border border-listening-sky/30 rounded-xl px-4 py-2 text-center transition-all animate-fadeIn">
              <span className="text-[11px] font-bold text-primary block uppercase tracking-wider mb-0.5">
                सुनाई दे रहा है (Live Hearing):
              </span>
              <p className="text-sm font-semibold text-on-surface italic">
                "{liveInterim}"
              </p>
            </div>
          )}

          {/* Done Speaking Shortcut Button */}
          {voiceState === 'listening' && (
            <button
              type="button"
              onClick={() => {
                speechService.stop();
                audioVisualizer.stop();
                const textToSend = liveInterim.trim();
                setLiveInterim('');
                if (textToSend) {
                  setVoiceState('processing');
                  processPatientUtterance(activeCase?.id, textToSend)
                    .finally(() => setVoiceState((prev) => (prev === 'processing' ? 'idle' : prev)));
                } else {
                  setVoiceState('idle');
                }
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-secondary-container text-on-secondary-container hover:bg-secondary/30 text-xs font-semibold transition-colors shadow-2xs"
            >
              <Check className="w-3.5 h-3.5" />
              <span>बोल दिया (Done Speaking)</span>
            </button>
          )}

          {/* Speech Error Banner */}
          {speechError && (
            <div className="w-full max-w-md bg-amber-50 border border-amber-300 rounded-xl px-3 py-2 flex items-center justify-between gap-2 shadow-2xs">
              <div className="flex items-center gap-2 text-left">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                <p className="text-xs font-semibold text-amber-900">{speechError}</p>
              </div>
              <button
                type="button"
                onClick={() => setSpeechError(null)}
                className="text-amber-800 hover:text-amber-950 text-xs font-bold px-1.5 py-0.5 rounded"
                aria-label="Dismiss error"
              >
                ✕
              </button>
            </div>
          )}

          {/* 32-Bar Audio Waveform Canvas */}
          <canvas
            ref={canvasRef}
            width={320}
            height={48}
            className="w-full max-w-sm h-12 mx-auto"
            aria-label="Live Voice Waveform"
          />
        </div>

        {/* 4. Bilingual Conversational Speech Stream */}
        <div className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-gutter-md shadow-2xs flex flex-col gap-gutter-sm max-h-72 overflow-y-auto">
          {(activeCase?.messages || []).map((msg) => {
            const isPatient = msg.sender === 'patient';
            return (
              <div
                key={msg.id}
                className={`animate-bubble flex flex-col ${
                  isPatient ? 'items-end' : 'items-start'
                }`}
              >
                <div className="flex items-center gap-1.5 mb-1 px-1">
                  {isPatient ? (
                    <>
                      <span className="font-label text-label-sm text-on-surface-variant font-medium">
                        आप (Patient)
                      </span>
                      <User className="w-3.5 h-3.5 text-primary" />
                    </>
                  ) : (
                    <>
                      <Bot className="w-3.5 h-3.5 text-secondary" />
                      <span className="font-label text-label-sm text-secondary font-bold">
                        VaniCare AI
                      </span>
                      <button
                        type="button"
                        onClick={() => handlePlayAudio(msg.hi || msg.en)}
                        className="p-0.5 hover:text-primary rounded"
                        title="Replay Audio"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                </div>

                <div
                  className={`max-w-[88%] px-gutter-lg py-gutter-sm rounded-2xl shadow-2xs ${
                    isPatient
                      ? 'bg-patient-bubble text-on-patient-bubble border border-primary/20 rounded-br-xs'
                      : 'bg-surface-container-lowest text-on-surface border border-outline-variant rounded-bl-xs'
                  }`}
                >
                  <p className="font-devanagari text-devanagari-md font-medium text-on-surface leading-relaxed">
                    {msg.hi}
                  </p>
                  <p className="font-body text-body-sm text-on-surface-variant mt-1 italic">
                    {msg.en || msg.hinglish}
                  </p>
                </div>
              </div>
            );
          })}
          <div ref={chatBottomRef} />
        </div>

        {/* 5. Verbal Read-Back Confirmation Card */}
        <article className="bg-surface-container-lowest border-2 border-primary/50 rounded-2xl p-gutter-md shadow-sm">
          <div className="flex items-center justify-between gap-gutter-sm mb-gutter-xs">
            <span className="font-label text-label-sm text-primary uppercase tracking-wide font-bold flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-primary" />
              <span>सत्यापन (Verbal Confirmation Check)</span>
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handlePlayAudio(dynamicSummary)}
                className="inline-flex items-center gap-1 text-label-xs font-semibold px-2.5 py-1 rounded-full bg-surface-container-low hover:bg-surface-container text-primary border border-outline-variant transition-colors"
                title="Play summary aloud"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>सुनें (Listen)</span>
              </button>
              {readBackStatus === 'confirmed' && (
                <span className="inline-flex items-center gap-1 text-routine font-bold text-label-sm bg-routine-container px-2.5 py-0.5 rounded-full">
                  <Check className="w-3.5 h-3.5" />
                  पुष्टि हो चुकी है
                </span>
              )}
            </div>
          </div>

          <p className="font-devanagari text-title-md text-on-surface mb-gutter-md leading-relaxed">
            &ldquo;{dynamicSummary}&rdquo;
          </p>

          <div className="grid grid-cols-2 gap-gutter-sm">
            <button
              type="button"
              onClick={() => handleConfirmReadBack(true)}
              className="inline-flex items-center justify-center gap-2 py-3 px-gutter-md rounded-xl bg-routine text-on-routine font-label text-label-md font-bold hover:opacity-95 active:scale-98 transition-all shadow-sm"
            >
              <Check className="w-4 h-4 stroke-[2.5]" />
              <span>हाँ, बिल्कुल सही है</span>
            </button>
            <button
              type="button"
              onClick={() => handleConfirmReadBack(false)}
              className="inline-flex items-center justify-center gap-2 py-3 px-gutter-md rounded-xl bg-surface-container-low text-on-surface border border-outline-variant font-label text-label-md font-semibold hover:bg-surface-container active:scale-98 transition-all"
            >
              <X className="w-4 h-4 stroke-[2.5]" />
              <span>नहीं, कुछ बदलना है</span>
            </button>
          </div>
        </article>

        {/* 6. Quick Touch Fallback Grid (8 Common OPD Symptoms) */}
        <div className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-gutter-md shadow-2xs">
          <div className="flex items-center justify-between mb-gutter-sm">
            <h2 className="font-label text-label-md text-on-surface-variant font-bold">
              स्क्रीन पर छूकर लक्षण चुनें (Touch to Add Symptoms)
            </h2>
            <span className="font-body text-body-sm text-outline">
              8 common OPD symptoms
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-gutter-sm">
            {PATIENT_SYMPTOMS.map((sym) => {
              const active = selectedTiles.includes(sym.id);
              const IconComp = sym.icon;
              return (
                <button
                  key={sym.id}
                  type="button"
                  onClick={() => handleSelectSymptom(sym)}
                  className={`text-left p-gutter-sm rounded-xl border transition-all duration-state-change flex flex-col gap-1 active:scale-98 ${
                    active
                      ? 'bg-primary-container border-primary text-on-primary-container shadow-2xs ring-1 ring-primary'
                      : 'bg-surface-container-lowest border-outline-variant text-on-surface hover:border-primary/50 hover:bg-surface-container-low'
                  }`}
                >
                  <div className="flex items-center justify-between gap-gutter-xs">
                    <IconComp
                      className={`w-4 h-4 ${
                        active ? 'text-primary' : 'text-on-surface-variant'
                      }`}
                    />
                    {active && <Check className="w-3.5 h-3.5 text-primary stroke-[3]" />}
                  </div>
                  <span className="font-devanagari text-title-sm font-bold mt-0.5">
                    {sym.hi}
                  </span>
                  <span className="font-body text-body-sm text-on-surface-variant">
                    {sym.en}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </main>

      {/* 7. Safety Footer & Status Disclaimer */}
      <footer className="bg-surface-container-lowest border-t border-outline-variant px-gutter-md py-3 text-center text-on-surface-variant text-body-sm">
        <p className="font-devanagari leading-relaxed">
          वाणीकेयर केवल आपकी बात डॉक्टर तक पहुँचाने में मदद करता है। सभी चिकित्सीय जांच और दवा का निर्णय डॉक्टर साहब लेंगे।
        </p>
      </footer>
    </div>
  );
}
