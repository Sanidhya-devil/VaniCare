/**
 * Web Speech API wrapper for speech recognition (STT) and speech synthesis (TTS).
 * Enforces turn-based intake, acoustic echo suppression, and structured error handling.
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

    this.initRecognition();
  }

  initRecognition() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      console.warn('SpeechRecognition API is not supported in this browser.');
      return;
    }

    this.recognition = new SpeechRecognition();
    // Turn-based single utterance mode: prevents mic from staying open indefinitely
    // and avoids capturing ambient chatter or trailing words.
    this.recognition.continuous = false;
    this.recognition.interimResults = true;
    this.recognition.lang = this.preferredLang;

    this.recognition.onresult = (event) => {
      let interimTranscript = '';
      let finalTranscript = '';

      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          finalTranscript += event.results[i][0].transcript;
        } else {
          interimTranscript += event.results[i][0].transcript;
        }
      }

      const trimmedFinal = finalTranscript.trim();
      const trimmedInterim = interimTranscript.trim();

      if (this.onResultCallback) {
        this.onResultCallback({
          final: trimmedFinal,
          interim: trimmedInterim
        });
      }

      // Once final sentence is recognized, immediately stop listening
      // so no trailing speech or background noise gets captured.
      if (trimmedFinal) {
        this.stop();
      }
    };

    this.recognition.onerror = (event) => {
      console.warn('SpeechRecognition error:', event.error);
      this.isListening = false;

      let friendlyMessage = 'आवाज़ पहचानने में समस्या आई। कृपया फिर से बोलें।';
      if (event.error === 'no-speech') {
        friendlyMessage = 'माइक में कोई आवाज़ सुनाई नहीं दी। कृपया फिर से बोलें।';
      } else if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        friendlyMessage = 'माइक की अनुमति नहीं मिली। कृपया ब्राउज़र सेटिंग्स में माइक चालू करें।';
      } else if (event.error === 'audio-capture') {
        friendlyMessage = 'माइक उपलब्ध नहीं है या किसी अन्य ऐप द्वारा उपयोग में है।';
      } else if (event.error === 'network') {
        friendlyMessage = 'नेटवर्क समस्या के कारण वॉयस नहीं चल पाई। कृपया नीचे लक्षण चुनें।';
      } else if (event.error === 'aborted') {
        return; // User or system stopped listening intentionally
      }

      if (this.onErrorCallback) {
        this.onErrorCallback({
          code: event.error,
          message: friendlyMessage
        });
      }
    };

    this.recognition.onend = () => {
      this.isListening = false;
      if (this.onEndCallback) {
        this.onEndCallback();
      }
    };
  }

  setLanguage(langCode) {
    this.preferredLang = langCode;
    if (this.recognition) {
      this.recognition.lang = langCode;
    }
  }

  /**
   * Starts speech recognition turn safely.
   */
  start(onResult, onError, onEnd) {
    if (!this.recognition) {
      console.warn('Speech recognition not supported.');
      if (onError) {
        onError({
          code: 'not-supported',
          message: 'इस ब्राउज़र में वॉयस रिकॉग्निशन सपोर्ट नहीं है। Chrome या Edge का उपयोग करें।'
        });
      }
      return false;
    }

    // If currently speaking, stop TTS first to avoid echo/feedback
    if (this.isSpeaking) {
      this.stopSpeaking();
    }

    // If already listening, stop first to avoid InvalidStateError
    if (this.isListening) {
      this.stop();
    }

    this.onResultCallback = onResult;
    this.onErrorCallback = onError;
    this.onEndCallback = onEnd;

    try {
      this.recognition.start();
      this.isListening = true;
      return true;
    } catch (err) {
      console.warn('Recognition start error:', err);
      this.isListening = false;
      if (onError) {
        onError({
          code: 'start-error',
          message: 'माइक चालू करने में समस्या आई। कृपया दोबारा दबाएं।'
        });
      }
      return false;
    }
  }

  /**
   * Stops microphone listening and releases audio pipeline.
   */
  stop() {
    if (this.recognition) {
      try {
        this.recognition.stop();
      } catch (err) {
        // Recognition might already have stopped
      }
    }
    this.isListening = false;
  }

  /**
   * Force-aborts speech recognition without waiting for trailing audio.
   */
  abort() {
    if (this.recognition) {
      try {
        this.recognition.abort();
      } catch (err) {}
    }
    this.isListening = false;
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
    if (!window.speechSynthesis) {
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
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    this.notifySpeakingState(false);
  }
}

export const speechService = new SpeechService();
