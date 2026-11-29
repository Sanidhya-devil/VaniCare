import React from 'react';
import { Mic, Loader2, Volume2, MicOff } from 'lucide-react';

export default function PulseMic({ voiceState, onToggleMic }) {
  const getLabel = () => {
    switch (voiceState) {
      case 'listening':
        return 'Sun rahi hoon... (Listening in Hindi/Hinglish)';
      case 'processing':
        return 'Samajh rahi hoon... (Processing clinical speech)';
      case 'speaking':
        return 'Bol rahi hoon... (AI speaking response)';
      default:
        return 'Mic Paused — Tap to speak (आवाज़ से बोलें)';
    }
  };

  const getSubLabel = () => {
    switch (voiceState) {
      case 'listening':
        return 'Speak freely in everyday Hindi or Hinglish';
      case 'processing':
        return 'Extracting symptoms & checking red flags';
      case 'speaking':
        return 'Verifying case details with patient';
      default:
        return 'Tap large button or use symptom touch tiles';
    }
  };

  return (
    <div className="flex flex-col items-center gap-gutter-sm">
      <div className="relative flex items-center justify-center w-24 h-24">
        {/* Animated Ripple Rings */}
        {voiceState === 'listening' && (
          <span
            className="absolute inset-2 rounded-full bg-listening-sky/40 animate-mic-listening"
            aria-hidden="true"
          />
        )}
        {voiceState === 'processing' && (
          <span
            className="absolute inset-2 rounded-full bg-processing-amber/40 animate-mic-processing"
            aria-hidden="true"
          />
        )}
        {voiceState === 'speaking' && (
          <span
            className="absolute inset-2 rounded-full bg-primary/30 animate-ping"
            aria-hidden="true"
          />
        )}

        {/* 80px Interactive Circular Button */}
        <button
          type="button"
          onClick={onToggleMic}
          aria-label={
            voiceState === 'listening'
              ? 'Microphone listening, tap to process'
              : 'Tap to start listening'
          }
          className={`relative z-10 w-20 h-20 rounded-full flex items-center justify-center text-on-primary shadow-lg transition-transform duration-state-change hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/40 ${
            voiceState === 'listening'
              ? 'bg-listening-emerald hover:bg-secondary'
              : voiceState === 'processing'
              ? 'bg-processing-amber'
              : voiceState === 'speaking'
              ? 'bg-primary'
              : 'bg-primary hover:bg-on-primary-container'
          }`}
        >
          {voiceState === 'processing' ? (
            <Loader2 className="w-8 h-8 animate-spin" />
          ) : voiceState === 'speaking' ? (
            <Volume2 className="w-8 h-8 animate-pulse" />
          ) : voiceState === 'listening' ? (
            <Mic className="w-8 h-8" />
          ) : (
            <MicOff className="w-8 h-8 opacity-90" />
          )}
        </button>
      </div>

      <div className="text-center">
        <p className="font-label text-label-md text-on-surface font-semibold">
          {getLabel()}
        </p>
        <p className="font-body text-body-sm text-on-surface-variant">
          {getSubLabel()}
        </p>
      </div>
    </div>
  );
}
