/**
 * Text-to-Speech Service
 * Supports both local (browser-based) and external (ElevenLabs) TTS
 */

export type TTSProvider = "local" | "elevenlabs" | "auto";

export interface TTSVoice {
  id: string;
  name: string;
  language: string;
  gender: "male" | "female" | "neutral";
  provider: TTSProvider;
  previewUrl?: string;
  description?: string;
}

export interface TTSOptions {
  speed?: number;       // 0.5 to 2.0
  pitch?: number;       // 0.5 to 2.0
  volume?: number;      // 0 to 1
  format?: "mp3" | "wav" | "ogg";
}

export interface TTSResult {
  audioUrl: string;
  duration: number;     // in milliseconds
  format: string;
  provider: TTSProvider;
}

// Browser's built-in Web Speech API voices
export const getLocalVoices = (): Promise<TTSVoice[]> => {
  return new Promise((resolve) => {
    const synth = window.speechSynthesis;

    const loadVoices = () => {
      const voices = synth.getVoices();
      const ttsVoices: TTSVoice[] = voices.map((voice) => ({
        id: `local_${voice.name.replace(/\s+/g, "_")}`,
        name: voice.name,
        language: voice.lang,
        gender: voice.name.toLowerCase().includes("female") ? "female" :
                voice.name.toLowerCase().includes("male") ? "male" : "neutral",
        provider: "local",
        description: `${voice.lang} - ${voice.localService ? "Local" : "Network"}`
      }));
      resolve(ttsVoices);
    };

    if (synth.getVoices().length > 0) {
      loadVoices();
    } else {
      synth.onvoiceschanged = loadVoices;
      // Fallback timeout
      setTimeout(() => {
        if (synth.getVoices().length === 0) {
          resolve([]);
        }
      }, 1000);
    }
  });
};

// Generate audio using browser's Web Speech API
export const generateLocalTTS = async (
  text: string,
  voiceId: string,
  options: TTSOptions = {}
): Promise<TTSResult> => {
  return new Promise((resolve, reject) => {
    const synth = window.speechSynthesis;
    const voices = synth.getVoices();

    const voiceName = voiceId.replace("local_", "").replace(/_/g, " ");
    const voice = voices.find((v) => v.name === voiceName);

    if (!voice) {
      reject(new Error(`Voice not found: ${voiceId}`));
      return;
    }

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.voice = voice;
    utterance.rate = options.speed || 1;
    utterance.pitch = options.pitch || 1;
    utterance.volume = options.volume || 1;

    // For local TTS, we can't easily get the audio URL
    // We'll use MediaRecorder to capture the audio
    const audioContext = new AudioContext();
    const destination = audioContext.createMediaStreamDestination();
    const mediaRecorder = new MediaRecorder(destination.stream);
    const chunks: Blob[] = [];

    mediaRecorder.ondataavailable = (e) => {
      if (e.data.size > 0) {
        chunks.push(e.data);
      }
    };

    mediaRecorder.onstop = () => {
      const blob = new Blob(chunks, { type: "audio/webm" });
      const audioUrl = URL.createObjectURL(blob);

      // Estimate duration based on text length and speed
      const wordsPerMinute = 150 * (options.speed || 1);
      const wordCount = text.split(/\s+/).length;
      const duration = (wordCount / wordsPerMinute) * 60 * 1000;

      resolve({
        audioUrl,
        duration,
        format: "webm",
        provider: "local"
      });
    };

    utterance.onstart = () => {
      mediaRecorder.start();
    };

    utterance.onend = () => {
      mediaRecorder.stop();
    };

    utterance.onerror = (event) => {
      reject(new Error(`Speech synthesis error: ${event.error}`));
    };

    synth.speak(utterance);
  });
};

// ElevenLabs API integration
export const generateElevenLabsTTS = async (
  text: string,
  voiceId: string,
  apiKey: string,
  options: TTSOptions = {}
): Promise<TTSResult> => {
  const response = await fetch(
    `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`,
    {
      method: "POST",
      headers: {
        "Accept": "audio/mpeg",
        "Content-Type": "application/json",
        "xi-api-key": apiKey
      },
      body: JSON.stringify({
        text,
        model_id: "eleven_monolingual_v1",
        voice_settings: {
          stability: 0.5,
          similarity_boost: 0.5,
          style: 0,
          use_speaker_boost: true
        }
      })
    }
  );

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.detail?.message || `ElevenLabs API error: ${response.status}`);
  }

  const audioBlob = await response.blob();
  const audioUrl = URL.createObjectURL(audioBlob);

  // Get duration from audio
  const audio = new Audio(audioUrl);
  await new Promise((resolve) => {
    audio.onloadedmetadata = resolve;
  });

  return {
    audioUrl,
    duration: audio.duration * 1000,
    format: "mp3",
    provider: "elevenlabs"
  };
};

// Get ElevenLabs voices
export const getElevenLabsVoices = async (apiKey: string): Promise<TTSVoice[]> => {
  const response = await fetch("https://api.elevenlabs.io/v1/voices", {
    headers: {
      "xi-api-key": apiKey
    }
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch ElevenLabs voices: ${response.status}`);
  }

  const data = await response.json();

  return data.voices.map((voice: any) => ({
    id: voice.voice_id,
    name: voice.name,
    language: voice.labels?.language || "en",
    gender: voice.labels?.gender || "neutral",
    provider: "elevenlabs" as TTSProvider,
    previewUrl: voice.preview_url,
    description: voice.labels?.description || voice.description
  }));
};

// Main TTS function with auto-fallback
export const generateTTS = async (
  text: string,
  voiceId: string,
  provider: TTSProvider = "auto",
  options: TTSOptions = {},
  apiKey?: string
): Promise<TTSResult> => {
  // If auto, try ElevenLabs first if API key is available
  if (provider === "auto") {
    if (apiKey) {
      try {
        return await generateElevenLabsTTS(text, voiceId, apiKey, options);
      } catch (error) {
        console.warn("ElevenLabs failed, falling back to local TTS:", error);
        return await generateLocalTTS(text, voiceId, options);
      }
    }
    return await generateLocalTTS(text, voiceId, options);
  }

  if (provider === "elevenlabs") {
    if (!apiKey) {
      throw new Error("ElevenLabs API key is required");
    }
    return await generateElevenLabsTTS(text, voiceId, apiKey, options);
  }

  return await generateLocalTTS(text, voiceId, options);
};

// Check if local TTS is available
export const isLocalTTSAvailable = (): boolean => {
  return "speechSynthesis" in window;
};
