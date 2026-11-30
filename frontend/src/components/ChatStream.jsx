import React, { useEffect, useRef } from 'react';
import { User, Bot, Volume2 } from 'lucide-react';

export default function ChatStream({ messages, langPref = 'hi', onPlayAudio }) {
  const containerRef = useRef(null);
  const bottomRef = useRef(null);
  const prevCountRef = useRef(0);

  useEffect(() => {
    if (!containerRef.current) return;
    const currentCount = messages?.length || 0;
    if (prevCountRef.current === 0) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    } else if (currentCount > prevCountRef.current) {
      containerRef.current.scrollTo({
        top: containerRef.current.scrollHeight,
        behavior: 'smooth'
      });
    }
    prevCountRef.current = currentCount;
  }, [messages]);

  return (
    <div
      ref={containerRef}
      className="flex flex-col gap-gutter-sm max-h-72 overflow-y-auto pr-gutter-xs"
      aria-label="Bilingual Voice Transcript"
    >
      {messages.map((msg) => {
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
                  <span className="font-label text-label-sm text-on-surface-variant">Patient (रोगी)</span>
                  <User className="w-3.5 h-3.5 text-primary" />
                </>
              ) : (
                <>
                  <Bot className="w-3.5 h-3.5 text-secondary" />
                  <span className="font-label text-label-sm text-secondary font-medium">VaniCare AI</span>
                  {onPlayAudio && (
                    <button
                      type="button"
                      onClick={() => onPlayAudio(msg.hi || msg.hinglish)}
                      className="ml-1 p-0.5 text-on-surface-variant hover:text-primary rounded"
                      title="Play audio response"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </>
              )}
            </div>

            <div
              className={`max-w-[90%] px-gutter-lg py-gutter-sm rounded-xl shadow-xs ${
                isPatient
                  ? 'bg-patient-bubble text-on-patient-bubble border border-primary/20 rounded-br-sm'
                  : 'bg-surface-container-lowest text-on-surface border border-outline-variant rounded-bl-sm'
              }`}
            >
              {langPref === 'hi' ? (
                <>
                  <p className="font-devanagari text-devanagari-md text-on-surface leading-relaxed">
                    {msg.hi}
                  </p>
                  <p className="font-body text-body-sm text-on-surface-variant mt-1 text-pretty italic">
                    {msg.hinglish}
                  </p>
                </>
              ) : (
                <>
                  <p className="font-body text-body-md text-on-surface font-medium leading-relaxed">
                    {msg.hinglish}
                  </p>
                  <p className="font-devanagari text-devanagari-sm text-on-surface-variant mt-1 text-pretty">
                    {msg.hi}
                  </p>
                </>
              )}
            </div>
          </div>
        );
      })}
      <div ref={bottomRef} />
    </div>
  );
}
