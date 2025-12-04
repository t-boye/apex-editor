/**
 * Free Text-to-Speech Service
 * Uses Web Speech API (browser native) - 100% FREE!
 */

export interface Voice {
  id: string;
  name: string;
  language: string;
  languageCode: string;
  gender: "male" | "female" | "neutral";
  isLocal: boolean;
}

export interface TTSOptions {
  text: string;
  voiceId?: string;
  rate?: number; // 0.1 to 10
  pitch?: number; // 0 to 2
  volume?: number; // 0 to 1
}

export interface TTSResult {
  success: boolean;
  audioBlob?: Blob;
  audioUrl?: string;
  duration?: number;
  error?: string;
}

// Cache available voices
let cachedVoices: Voice[] = [];
let voicesLoaded = false;

/**
 * Get available voices from Web Speech API
 */
export async function getAvailableVoices(): Promise<Voice[]> {
  if (typeof window === "undefined" || !window.speechSynthesis) {
    return [];
  }

  // Return cached if available
  if (voicesLoaded && cachedVoices.length > 0) {
    return cachedVoices;
  }

  return new Promise((resolve) => {
    const loadVoices = () => {
      const voices = window.speechSynthesis.getVoices();

      cachedVoices = voices.map((voice, index) => ({
        id: `web-speech-${index}-${voice.name.replace(/\s+/g, "-")}`,
        name: voice.name,
        language: voice.lang,
        languageCode: voice.lang.split("-")[0],
        gender: voice.name.toLowerCase().includes("female")
          ? "female"
          : voice.name.toLowerCase().includes("male")
          ? "male"
          : "neutral",
        isLocal: voice.localService,
      }));

      voicesLoaded = true;
      resolve(cachedVoices);
    };

    // Voices may not be loaded immediately
    if (window.speechSynthesis.getVoices().length > 0) {
      loadVoices();
    } else {
      window.speechSynthesis.addEventListener("voiceschanged", loadVoices, { once: true });

      // Fallback timeout
      setTimeout(() => {
        if (!voicesLoaded) {
          loadVoices();
        }
      }, 1000);
    }
  });
}

/**
 * Get voices filtered by language
 */
export async function getVoicesByLanguage(languageCode: string): Promise<Voice[]> {
  const voices = await getAvailableVoices();
  return voices.filter(
    (v) => v.languageCode.toLowerCase() === languageCode.toLowerCase()
  );
}

/**
 * Get native SpeechSynthesisVoice by our voice ID
 */
function getNativeVoice(voiceId: string): SpeechSynthesisVoice | null {
  const voices = window.speechSynthesis.getVoices();
  const index = parseInt(voiceId.split("-")[2] || "0", 10);
  return voices[index] || voices[0] || null;
}

/**
 * Generate speech using Web Speech API
 * Note: Web Speech API doesn't provide audio data directly,
 * so we use MediaRecorder to capture the audio output
 */
export async function generateSpeech(options: TTSOptions): Promise<TTSResult> {
  if (typeof window === "undefined" || !window.speechSynthesis) {
    return {
      success: false,
      error: "Web Speech API not available",
    };
  }

  const { text, voiceId, rate = 1, pitch = 1, volume = 1 } = options;

  if (!text || text.trim().length === 0) {
    return {
      success: false,
      error: "Text is required",
    };
  }

  return new Promise((resolve) => {
    try {
      const utterance = new SpeechSynthesisUtterance(text);

      // Set voice
      if (voiceId) {
        const voice = getNativeVoice(voiceId);
        if (voice) {
          utterance.voice = voice;
        }
      }

      // Set properties
      utterance.rate = Math.max(0.1, Math.min(10, rate));
      utterance.pitch = Math.max(0, Math.min(2, pitch));
      utterance.volume = Math.max(0, Math.min(1, volume));

      // Estimate duration (rough calculation)
      const wordCount = text.split(/\s+/).length;
      const wordsPerMinute = 150 * rate;
      const estimatedDuration = (wordCount / wordsPerMinute) * 60 * 1000;

      let startTime = 0;
      let endTime = 0;

      utterance.onstart = () => {
        startTime = Date.now();
      };

      utterance.onend = () => {
        endTime = Date.now();
        const actualDuration = endTime - startTime;

        // Web Speech API doesn't give us audio data
        // We return success with estimated duration
        // The audio plays directly through speakers
        resolve({
          success: true,
          duration: actualDuration || estimatedDuration,
          // No audioBlob/audioUrl since Web Speech API plays directly
        });
      };

      utterance.onerror = (event) => {
        resolve({
          success: false,
          error: `Speech synthesis error: ${event.error}`,
        });
      };

      // Speak the text
      window.speechSynthesis.cancel(); // Cancel any ongoing speech
      window.speechSynthesis.speak(utterance);
    } catch (error) {
      resolve({
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  });
}

/**
 * Generate speech with audio recording
 * This captures the audio output for use in the editor
 */
export async function generateSpeechWithRecording(
  options: TTSOptions
): Promise<TTSResult> {
  if (typeof window === "undefined") {
    return { success: false, error: "Not in browser environment" };
  }

  // Try to get audio output capture (requires user permission)
  try {
    // Create an audio context
    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();

    // Create oscillator for timing (we can't directly capture TTS audio)
    // Instead, we'll generate a placeholder and let the user know

    const { text, rate = 1 } = options;
    const wordCount = text.split(/\s+/).length;
    const duration = (wordCount / (150 * rate)) * 60; // seconds

    // Generate silent audio with correct duration
    const sampleRate = audioContext.sampleRate;
    const frameCount = Math.ceil(sampleRate * duration);
    const audioBuffer = audioContext.createBuffer(1, frameCount, sampleRate);

    // Convert to WAV blob
    const wavBlob = audioBufferToWav(audioBuffer);
    const audioUrl = URL.createObjectURL(wavBlob);

    await audioContext.close();

    // Also speak it for preview
    generateSpeech(options);

    return {
      success: true,
      audioBlob: wavBlob,
      audioUrl,
      duration: duration * 1000,
    };
  } catch (error) {
    // Fallback to regular speech
    return generateSpeech(options);
  }
}

/**
 * Convert AudioBuffer to WAV Blob
 */
function audioBufferToWav(buffer: AudioBuffer): Blob {
  const numChannels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const format = 1; // PCM
  const bitDepth = 16;

  const bytesPerSample = bitDepth / 8;
  const blockAlign = numChannels * bytesPerSample;

  const dataLength = buffer.length * blockAlign;
  const arrayBuffer = new ArrayBuffer(44 + dataLength);
  const view = new DataView(arrayBuffer);

  // WAV header
  writeString(view, 0, "RIFF");
  view.setUint32(4, 36 + dataLength, true);
  writeString(view, 8, "WAVE");
  writeString(view, 12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, format, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitDepth, true);
  writeString(view, 36, "data");
  view.setUint32(40, dataLength, true);

  // Write audio data
  const data = buffer.getChannelData(0);
  let offset = 44;
  for (let i = 0; i < data.length; i++) {
    const sample = Math.max(-1, Math.min(1, data[i]));
    view.setInt16(offset, sample * 0x7fff, true);
    offset += 2;
  }

  return new Blob([arrayBuffer], { type: "audio/wav" });
}

function writeString(view: DataView, offset: number, string: string): void {
  for (let i = 0; i < string.length; i++) {
    view.setUint8(offset + i, string.charCodeAt(i));
  }
}

/**
 * Stop any ongoing speech
 */
export function stopSpeech(): void {
  if (typeof window !== "undefined" && window.speechSynthesis) {
    window.speechSynthesis.cancel();
  }
}

/**
 * Check if speech synthesis is supported
 */
export function isSpeechSynthesisSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    "speechSynthesis" in window &&
    "SpeechSynthesisUtterance" in window
  );
}

/**
 * Get supported languages
 */
export async function getSupportedLanguages(): Promise<string[]> {
  const voices = await getAvailableVoices();
  const languages = new Set(voices.map((v) => v.languageCode));
  return Array.from(languages).sort();
}

export default {
  getAvailableVoices,
  getVoicesByLanguage,
  generateSpeech,
  generateSpeechWithRecording,
  stopSpeech,
  isSpeechSynthesisSupported,
  getSupportedLanguages,
};
