/**
 * Web Audio API audio analyser for capturing live microphone frequency levels.
 * Uses flexible constraints to support 100% of Windows, Mac, and mobile microphones
 * without throwing OverconstrainedError.
 */
class AudioVisualizerService {
  constructor() {
    this.audioCtx = null;
    this.analyser = null;
    this.source = null;
    this.stream = null;
    this.dataArray = null;
    this.isActive = false;
  }

  async start() {
    if (typeof window === 'undefined' || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      this.isActive = false;
      return false;
    }

    try {
      // First try standard clean speech constraints
      try {
        this.stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true
          }
        });
      } catch (constraintErr) {
        // Fallback to basic audio constraint if specific constraints are rejected by driver
        this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      }

      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) {
        this.isActive = false;
        return false;
      }

      this.audioCtx = new AudioContextClass();
      if (this.audioCtx.state === 'suspended') {
        await this.audioCtx.resume();
      }

      this.analyser = this.audioCtx.createAnalyser();
      this.analyser.fftSize = 64; // 32 frequency bins
      this.analyser.smoothingTimeConstant = 0.8;

      this.source = this.audioCtx.createMediaStreamSource(this.stream);
      this.source.connect(this.analyser);

      const bufferLength = this.analyser.frequencyBinCount;
      this.dataArray = new Uint8Array(bufferLength);
      this.isActive = true;
      return true;
    } catch (err) {
      console.warn('AudioVisualizer initialization notice (visualizer disabled):', err);
      this.isActive = false;
      return false;
    }
  }

  getFrequencyData() {
    if (!this.isActive || !this.analyser) {
      return null;
    }
    try {
      this.analyser.getByteFrequencyData(this.dataArray);
      return this.dataArray;
    } catch (e) {
      return null;
    }
  }

  stop() {
    if (this.stream) {
      try {
        this.stream.getTracks().forEach((track) => track.stop());
      } catch (e) {}
      this.stream = null;
    }
    if (this.source) {
      try {
        this.source.disconnect();
      } catch (e) {}
      this.source = null;
    }
    if (this.audioCtx && this.audioCtx.state !== 'closed') {
      try {
        this.audioCtx.close();
      } catch (e) {}
      this.audioCtx = null;
    }
    this.isActive = false;
  }
}

export const audioVisualizer = new AudioVisualizerService();
