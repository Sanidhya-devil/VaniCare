/**
 * Web Speech API wrapper for speech recognition (STT) and speech synthesis (TTS).
 * Enforces turn-based intake, acoustic echo suppression, dynamic silence finalization,
 * and fresh recognition instance lifecycle for 100% reliable microphone operation.
 */

class SpeechService {
  constructor() {
    this.recognition = null;
    this.isListening = false;
    this.isSpeaking = false;
    this.onResultCallback = null;
    this.onErrorCallback = null;
    this.onEndCallback = null;
    this.preferredLang = 'hi-IN'; // Default to Hindi
    this.speakingListeners = [];
    this.lastInterim = '';
    this.hasDispatchedFinal = false;
    this.silenceTimer = null;
  }

  isSupported() {
    return (
      typeof window !== 'undefined' &&
      !!(window.SpeechRecognition || window.webkitSpeechRecognition)
    );
  }

  setLanguage(langCode) {
    this.preferredLang = langCode || 'hi-IN';
    if (this.recognition) {
      this.recognition.lang = this.preferredLang;
    }
  }

  /**
   * Starts speech recognition turn safely with a fresh instance.
   */
  start(onResult, onError, onEnd) {
    if (!this.isSupported()) {
      console.warn('SpeechRecognition API is not supported in this browser.');
      if (onError) {
        onError({
          code: 'not-supported',
          message: 'इस ब्राउज़र में वॉयस रिकॉग्निशन सपोर्ट नहीं है। कृपया Google Chrome या Microsoft Edge का उपयोग करें।'
        });
      }
      return false;
    }

    // Stop TTS speech if currently playing to prevent mic feedback
    if (this.isSpeaking) {
      this.stopSpeaking();
    }

    // Clean up any existing recognition instance to avoid InvalidStateError
    this.cleanupRecognition();

    this.onResultCallback = onResult;
    this.onErrorCallback = onError;
    this.onEndCallback = onEnd;
    this.lastInterim = '';
    this.hasDispatchedFinal = false;

    const SpeechRecognitionClass = window.SpeechRecognition || window.webkitSpeechRecognition;

    try {
      const rec = new SpeechRecognitionClass();
      // Continuous mode keeps the mic open across natural pauses in Hindi/Hinglish speech
      rec.continuous = true;
      rec.interimResults = true;
      rec.maxAlternatives = 1;
      rec.lang = this.preferredLang || 'hi-IN';

      rec.onstart = () => {
        this.isListening = true;
        this.resetSilenceTimer();
      };

      rec.onresult = (event) => {
        let interimTranscript = '';
        let finalTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          const res = event.results[i];
          if (res.isFinal) {
            finalTranscript += res[0].transcript;
          } else {
            interimTranscript += res[0].transcript;
          }
        }

        const trimmedFinal = finalTranscript.trim();
        const trimmedInterim = interimTranscript.trim();

        if (trimmedInterim) {
          this.lastInterim = trimmedInterim;
          // Reset silence timer whenever new interim speech is detected
          this.resetSilenceTimer();
        }

        if (this.onResultCallback) {
          this.onResultCallback({
            final: trimmedFinal,
            interim: trimmedInterim || this.lastInterim
          });
        }

        // When browser gives final sentence, complete utterance
        if (trimmedFinal && !this.hasDispatchedFinal) {
          this.hasDispatchedFinal = true;
          this.clearSilenceTimer();
          this.stop();
        }
      };

      rec.onerror = (event) => {
        console.warn('SpeechRecognition error:', event.error);

        // Ignore aborted error caused by user stopping
        if (event.error === 'aborted') {
          this.isListening = false;
          this.clearSilenceTimer();
          return;
        }

        // If no-speech error, but we captured interim words, finalize with what we heard!
        if (event.error === 'no-speech' && this.lastInterim && !this.hasDispatchedFinal) {
          this.hasDispatchedFinal = true;
          this.clearSilenceTimer();
          const savedInterim = this.lastInterim;
          this.lastInterim = '';
          if (this.onResultCallback) {
            this.onResultCallback({ final: savedInterim, interim: '' });
          }
          this.stop();
          return;
        }

        this.isListening = false;
        this.clearSilenceTimer();

        let friendlyMessage = 'आवाज़ पहचानने में समस्या आई। कृपया फिर से बोलें।';
        if (event.error === 'no-speech') {
          friendlyMessage = 'माइक में कोई आवाज़ सुनाई नहीं दी। कृपया फिर से बोलें।';
        } else if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          friendlyMessage = 'माइक की अनुमति (Permission) नहीं मिली। कृपया ब्राउज़र एड्रेस बार में माइक Allow करें।';
        } else if (event.error === 'audio-capture') {
          friendlyMessage = 'माइक उपलब्ध नहीं है। कृपया जांचें कि आपका माइक्रोफ़ोन चालू और कनेक्टेड है।';
        } else if (event.error === 'network') {
          friendlyMessage = 'नेटवर्क कनेक्शन की समस्या के कारण वॉयस नहीं चल पाई। कृपया नीचे लक्षण चुनें।';
        }

        if (this.onErrorCallback) {
          this.onErrorCallback({
            code: event.error,
            message: friendlyMessage
          });
        }
      };

      rec.onend = () => {
        this.isListening = false;
        this.clearSilenceTimer();

        // If onend fired and we have pending interim that was never dispatched as final:
        if (this.lastInterim && !this.hasDispatchedFinal) {
          this.hasDispatchedFinal = true;
          const textToSend = this.lastInterim;
          this.lastInterim = '';
          if (this.onResultCallback) {
            this.onResultCallback({ final: textToSend, interim: '' });
          }
        }

        if (this.onEndCallback) {
          this.onEndCallback();
        }
      };

      this.recognition = rec;
      rec.start();
      this.isListening = true;
      return true;
    } catch (err) {
      console.warn('Recognition start exception:', err);
      this.isListening = false;
      this.clearSilenceTimer();
      if (onError) {
        onError({
          code: 'start-error',
          message: 'माइक चालू करने में समस्या आई। कृपया दोबारा दबाएं।'
        });
      }
      return false;
    }
  }

  resetSilenceTimer() {
    this.clearSilenceTimer();
    // After user speaks, if 2.2 seconds of silence follow, automatically finalize utterance
    this.silenceTimer = setTimeout(() => {
      if (this.isListening && this.lastInterim && !this.hasDispatchedFinal) {
        this.hasDispatchedFinal = true;
        const textToSend = this.lastInterim;
        this.lastInterim = '';
        if (this.onResultCallback) {
          this.onResultCallback({ final: textToSend, interim: '' });
        }
        this.stop();
      }
    }, 2200);
  }

  clearSilenceTimer() {
    if (this.silenceTimer) {
      clearTimeout(this.silenceTimer);
      this.silenceTimer = null;
    }
  }

  cleanupRecognition() {
    this.clearSilenceTimer();
    if (this.recognition) {
      try {
        this.recognition.onstart = null;
        this.recognition.onresult = null;
        this.recognition.onerror = null;
        this.recognition.onend = null;
        this.recognition.abort();
      } catch (err) {}
      this.recognition = null;
    }
    this.isListening = false;
  }

  /**
   * Stops microphone listening and releases audio pipeline.
   */
  stop() {
    this.clearSilenceTimer();
    if (this.recognition) {
      try {
        this.recognition.stop();
      } catch (err) {}
    }
    this.isListening = false;
  }

  /**
   * Force-aborts speech recognition without waiting for trailing audio.
   */
  abort() {
    this.clearSilenceTimer();
    this.cleanupRecognition();
  }

  /**
   * Subscribe to TTS speaking status changes.
   */
  subscribeSpeakingState(listener) {
    this.speakingListeners.push(listener);
    return () => {
      this.speakingListeners = this.speakingListeners.filter((l) => l !== listener);
    };
  }

  notifySpeakingState(isSpeaking) {
    this.isSpeaking = isSpeaking;
    for (const listener of this.speakingListeners) {
      try {
        listener(isSpeaking);
      } catch (e) {
        console.error('Speaking listener error:', e);
      }
    }
  }

  /**
   * Speak text using Web Speech API synthesis with hi-IN or en-IN voice.
   * Automatically stops speech recognition before speaking to prevent self-hearing.
   */
  speak(text, lang = 'hi-IN', onStart, onEnd) {
    if (typeof window === 'undefined' || !window.speechSynthesis) {
      console.warn('SpeechSynthesis API not supported.');
      return;
    }

    // Always stop microphone listening before AI speaks to avoid feedback
    this.stop();

    window.speechSynthesis.cancel(); // Stop any pending speech

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.rate = 0.95; // Slightly slower for clinical clarity
    utterance.pitch = 1.0;

    const voices = window.speechSynthesis.getVoices();
    const targetVoice = voices.find((v) => v.lang.startsWith(lang.split('-')[0]) || v.lang === lang);
    if (targetVoice) {
      utterance.voice = targetVoice;
    }

    utterance.onstart = () => {
      this.notifySpeakingState(true);
      if (onStart) onStart();
    };

    utterance.onend = () => {
      this.notifySpeakingState(false);
      if (onEnd) onEnd();
    };

    utterance.onerror = () => {
      this.notifySpeakingState(false);
      if (onEnd) onEnd();
    };

    window.speechSynthesis.speak(utterance);
  }

  stopSpeaking() {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    this.notifySpeakingState(false);
  }
}

export const speechService = new SpeechService();
