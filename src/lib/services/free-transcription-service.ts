/**
 * Free Speech-to-Text Transcription Service
 * Uses Web Speech API (browser native) - 100% FREE!
 */

export interface TranscriptionWord {
  word: string;
  start: number; // Start time in seconds
  end: number; // End time in seconds
  confidence: number;
}

export interface TranscriptionResult {
  success: boolean;
  text?: string;
  words?: TranscriptionWord[];
  language?: string;
  duration?: number;
  error?: string;
}

export interface TranscriptionOptions {
  language?: string; // BCP-47 language code (e.g., 'en-US', 'es-ES')
  continuous?: boolean;
  interimResults?: boolean;
  onInterim?: (text: string) => void;
  onProgress?: (progress: number) => void;
}

// Type for SpeechRecognition (not in all TypeScript libs)
interface SpeechRecognitionEvent extends Event {
  results: SpeechRecognitionResultList;
  resultIndex: number;
}

interface SpeechRecognitionResultList {
  length: number;
  item(index: number): SpeechRecognitionResult;
  [index: number]: SpeechRecognitionResult;
}

interface SpeechRecognitionResult {
  length: number;
  item(index: number): SpeechRecognitionAlternative;
  [index: number]: SpeechRecognitionAlternative;
  isFinal: boolean;
}

interface SpeechRecognitionAlternative {
  transcript: string;
  confidence: number;
}

/**
 * Check if speech recognition is supported
 */
export function isSpeechRecognitionSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    ("SpeechRecognition" in window || "webkitSpeechRecognition" in window)
  );
}

/**
 * Get supported languages for speech recognition
 */
export function getSupportedLanguages(): { code: string; name: string }[] {
  return [
    { code: "en-US", name: "English (US)" },
    { code: "en-GB", name: "English (UK)" },
    { code: "es-ES", name: "Spanish (Spain)" },
    { code: "es-MX", name: "Spanish (Mexico)" },
    { code: "fr-FR", name: "French" },
    { code: "de-DE", name: "German" },
    { code: "it-IT", name: "Italian" },
    { code: "pt-BR", name: "Portuguese (Brazil)" },
    { code: "pt-PT", name: "Portuguese (Portugal)" },
    { code: "ru-RU", name: "Russian" },
    { code: "zh-CN", name: "Chinese (Simplified)" },
    { code: "zh-TW", name: "Chinese (Traditional)" },
    { code: "ja-JP", name: "Japanese" },
    { code: "ko-KR", name: "Korean" },
    { code: "ar-SA", name: "Arabic" },
    { code: "hi-IN", name: "Hindi" },
    { code: "nl-NL", name: "Dutch" },
    { code: "pl-PL", name: "Polish" },
    { code: "tr-TR", name: "Turkish" },
    { code: "vi-VN", name: "Vietnamese" },
    { code: "th-TH", name: "Thai" },
    { code: "id-ID", name: "Indonesian" },
    { code: "ms-MY", name: "Malay" },
    { code: "sv-SE", name: "Swedish" },
    { code: "da-DK", name: "Danish" },
    { code: "fi-FI", name: "Finnish" },
    { code: "no-NO", name: "Norwegian" },
  ];
}

/**
 * Transcribe speech from microphone in real-time
 */
export async function transcribeMicrophone(
  options: TranscriptionOptions = {}
): Promise<TranscriptionResult> {
  if (!isSpeechRecognitionSupported()) {
    return {
      success: false,
      error: "Speech recognition is not supported in this browser",
    };
  }

  const {
    language = "en-US",
    continuous = true,
    interimResults = true,
    onInterim,
  } = options;

  return new Promise((resolve) => {
    try {
      const SpeechRecognition =
        (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

      const recognition = new SpeechRecognition();
      recognition.lang = language;
      recognition.continuous = continuous;
      recognition.interimResults = interimResults;

      let finalTranscript = "";
      const words: TranscriptionWord[] = [];
      let currentTime = 0;

      recognition.onresult = (event: SpeechRecognitionEvent) => {
        let interimTranscript = "";

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          const transcript = result[0].transcript;
          const confidence = result[0].confidence;

          if (result.isFinal) {
            finalTranscript += transcript + " ";

            // Create word entries
            const wordList = transcript.trim().split(/\s+/);
            const wordDuration = 0.3; // Estimate ~300ms per word

            wordList.forEach((word) => {
              words.push({
                word,
                start: currentTime,
                end: currentTime + wordDuration,
                confidence,
              });
              currentTime += wordDuration;
            });
          } else {
            interimTranscript += transcript;
          }
        }

        if (interimResults && onInterim) {
          onInterim(finalTranscript + interimTranscript);
        }
      };

      recognition.onerror = (event: any) => {
        resolve({
          success: false,
          error: `Recognition error: ${event.error}`,
        });
      };

      recognition.onend = () => {
        resolve({
          success: true,
          text: finalTranscript.trim(),
          words,
          language,
          duration: currentTime,
        });
      };

      recognition.start();
    } catch (error) {
      resolve({
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  });
}

/**
 * Transcribe audio from a video/audio element
 * Note: This requires the audio to be played through speakers
 * as Web Speech API listens to microphone input
 */
export async function transcribeMediaElement(
  mediaElement: HTMLMediaElement,
  options: TranscriptionOptions = {}
): Promise<TranscriptionResult> {
  if (!isSpeechRecognitionSupported()) {
    return {
      success: false,
      error: "Speech recognition is not supported in this browser",
    };
  }

  const {
    language = "en-US",
    onInterim,
    onProgress,
  } = options;

  return new Promise((resolve) => {
    try {
      const SpeechRecognition =
        (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

      const recognition = new SpeechRecognition();
      recognition.lang = language;
      recognition.continuous = true;
      recognition.interimResults = true;

      let finalTranscript = "";
      const words: TranscriptionWord[] = [];
      const duration = mediaElement.duration;

      recognition.onresult = (event: SpeechRecognitionEvent) => {
        let interimTranscript = "";
        const currentTime = mediaElement.currentTime;

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          const transcript = result[0].transcript;
          const confidence = result[0].confidence;

          if (result.isFinal) {
            finalTranscript += transcript + " ";

            // Create word entries with timestamps
            const wordList = transcript.trim().split(/\s+/);
            const wordDuration = 0.3;
            let wordTime = Math.max(0, currentTime - wordList.length * wordDuration);

            wordList.forEach((word) => {
              words.push({
                word,
                start: wordTime,
                end: wordTime + wordDuration,
                confidence,
              });
              wordTime += wordDuration;
            });
          } else {
            interimTranscript += transcript;
          }
        }

        if (onInterim) {
          onInterim(finalTranscript + interimTranscript);
        }

        if (onProgress) {
          onProgress((currentTime / duration) * 100);
        }
      };

      recognition.onerror = (event: any) => {
        if (event.error !== "no-speech") {
          resolve({
            success: false,
            error: `Recognition error: ${event.error}`,
          });
        }
      };

      // When media ends, stop recognition
      const handleEnded = () => {
        recognition.stop();
      };

      mediaElement.addEventListener("ended", handleEnded, { once: true });

      recognition.onend = () => {
        mediaElement.removeEventListener("ended", handleEnded);
        resolve({
          success: true,
          text: finalTranscript.trim(),
          words,
          language,
          duration,
        });
      };

      // Start recognition and play media
      recognition.start();
      mediaElement.play();
    } catch (error) {
      resolve({
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  });
}

/**
 * Create a transcription session that can be controlled
 */
export class TranscriptionSession {
  private recognition: any;
  private isRunning = false;
  private transcript = "";
  private words: TranscriptionWord[] = [];
  private currentTime = 0;

  constructor(language = "en-US") {
    if (!isSpeechRecognitionSupported()) {
      throw new Error("Speech recognition not supported");
    }

    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    this.recognition = new SpeechRecognition();
    this.recognition.lang = language;
    this.recognition.continuous = true;
    this.recognition.interimResults = true;
  }

  onResult?: (result: { interim: string; final: string; words: TranscriptionWord[] }) => void;
  onError?: (error: string) => void;
  onEnd?: () => void;

  start(): void {
    if (this.isRunning) return;

    this.recognition.onresult = (event: SpeechRecognitionEvent) => {
      let interimTranscript = "";

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const transcript = result[0].transcript;
        const confidence = result[0].confidence;

        if (result.isFinal) {
          this.transcript += transcript + " ";

          const wordList = transcript.trim().split(/\s+/);
          const wordDuration = 0.3;

          wordList.forEach((word) => {
            this.words.push({
              word,
              start: this.currentTime,
              end: this.currentTime + wordDuration,
              confidence,
            });
            this.currentTime += wordDuration;
          });
        } else {
          interimTranscript += transcript;
        }
      }

      this.onResult?.({
        interim: interimTranscript,
        final: this.transcript,
        words: this.words,
      });
    };

    this.recognition.onerror = (event: any) => {
      this.onError?.(event.error);
    };

    this.recognition.onend = () => {
      this.isRunning = false;
      this.onEnd?.();
    };

    this.recognition.start();
    this.isRunning = true;
  }

  stop(): TranscriptionResult {
    if (this.isRunning) {
      this.recognition.stop();
    }

    return {
      success: true,
      text: this.transcript.trim(),
      words: this.words,
      duration: this.currentTime,
    };
  }

  abort(): void {
    if (this.isRunning) {
      this.recognition.abort();
    }
  }

  getTranscript(): string {
    return this.transcript.trim();
  }

  getWords(): TranscriptionWord[] {
    return this.words;
  }
}

/**
 * Simple function to convert words to SRT format
 */
export function wordsToSRT(words: TranscriptionWord[], chunkSize = 8): string {
  const chunks: string[] = [];
  let index = 1;

  for (let i = 0; i < words.length; i += chunkSize) {
    const chunk = words.slice(i, i + chunkSize);
    const start = chunk[0].start;
    const end = chunk[chunk.length - 1].end;
    const text = chunk.map((w) => w.word).join(" ");

    chunks.push(
      `${index}\n${formatSRTTime(start)} --> ${formatSRTTime(end)}\n${text}\n`
    );
    index++;
  }

  return chunks.join("\n");
}

function formatSRTTime(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  const ms = Math.floor((seconds % 1) * 1000);

  return `${hours.toString().padStart(2, "0")}:${minutes
    .toString()
    .padStart(2, "0")}:${secs.toString().padStart(2, "0")},${ms
    .toString()
    .padStart(3, "0")}`;
}

/**
 * Convert words to VTT format
 */
export function wordsToVTT(words: TranscriptionWord[], chunkSize = 8): string {
  const chunks: string[] = ["WEBVTT\n"];

  for (let i = 0; i < words.length; i += chunkSize) {
    const chunk = words.slice(i, i + chunkSize);
    const start = chunk[0].start;
    const end = chunk[chunk.length - 1].end;
    const text = chunk.map((w) => w.word).join(" ");

    chunks.push(`${formatVTTTime(start)} --> ${formatVTTTime(end)}\n${text}\n`);
  }

  return chunks.join("\n");
}

function formatVTTTime(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  const ms = Math.floor((seconds % 1) * 1000);

  return `${hours.toString().padStart(2, "0")}:${minutes
    .toString()
    .padStart(2, "0")}:${secs.toString().padStart(2, "0")}.${ms
    .toString()
    .padStart(3, "0")}`;
}

export default {
  isSpeechRecognitionSupported,
  getSupportedLanguages,
  transcribeMicrophone,
  transcribeMediaElement,
  TranscriptionSession,
  wordsToSRT,
  wordsToVTT,
};
