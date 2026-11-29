import React, { useEffect, useRef } from 'react';

export default function WaveformCanvas({ voiceState, frequencyData }) {
  const canvasRef = useRef(null);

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

      // Check if we have live microphone frequency data
      const liveData = frequencyData;
      const hasLiveData = liveData && liveData.length > 0 && voiceState === 'listening';

      for (let i = 0; i < bars; i++) {
        let amp = 4;

        if (hasLiveData) {
          // Normalize 0-255 byte value to bar height
          const binVal = liveData[i] || 0;
          amp = Math.max(4, (binVal / 255) * 36);
        } else if (voiceState === 'listening') {
          amp = 8 + Math.abs(Math.sin(phase * 1.4 + i * 0.45)) * 22;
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
          ctx.fillStyle = i % 2 === 0 ? '#059669' : '#0EA5E9';
        } else if (voiceState === 'processing') {
          ctx.fillStyle = '#D97706';
        } else if (voiceState === 'speaking') {
          ctx.fillStyle = '#0369A1';
        } else {
          ctx.fillStyle = '#CBD5E1';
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

  return (
    <canvas
      ref={canvasRef}
      width={280}
      height={44}
      className="w-full max-w-xs h-11 mx-auto"
      aria-label="Real-time voice audio waveform visualizer"
    />
  );
}
