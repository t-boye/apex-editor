/**
 * Transcription Service
 * Supports both local (browser-based) and external transcription APIs
 */

export type TranscriptionProvider = "local" | "whisper-api" | "external" | "auto";

export interface TranscriptionWord {
  word: string;
  start: number; // in seconds
  end: number;   // in seconds
  confidence?: number;
}

export interface TranscriptionSegment {
  id: number;
  text: string;
  start: number; // in seconds
  end: number;   // in seconds
  words?: TranscriptionWord[];
}

export interface TranscriptionResult {
  text: string;
  segments: TranscriptionSegment[];
  language: string;
  duration: number;
  provider: TranscriptionProvider;
}

export interface TranscriptionOptions {
  language?: string;      // ISO language code or "auto"
  wordTimestamps?: boolean;
  maxSegmentLength?: number; // in seconds
  prompt?: string;        // Context prompt for better accuracy
}

export interface TranscriptionProgress {
  status: "pending" | "processing" | "completed" | "failed";
  progress: number;       // 0-100
  message?: string;
}

// Check if Web Speech API is available
export const isSpeechRecognitionAvailable = (): boolean => {
  return "webkitSpeechRecognition" in window || "SpeechRecognition" in window;
};

// Local transcription using Web Speech API (live only, not for files)
export const createSpeechRecognition = (
  options: TranscriptionOptions = {}
): SpeechRecognition | null => {
  const SpeechRecognition =
    (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

  if (!SpeechRecognition) {
    return null;
  }

  const recognition = new SpeechRecognition();
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.lang = options.language || "en-US";

  return recognition;
};

// Transcribe audio file using external API
export const transcribeWithExternalAPI = async (
  audioUrl: string,
  options: TranscriptionOptions = {},
  onProgress?: (progress: TranscriptionProgress) => void
): Promise<TranscriptionResult> => {
  onProgress?.({ status: "pending", progress: 0, message: "Starting transcription..." });

  const response = await fetch("/api/transcribe", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      url: audioUrl,
      targetLanguage: options.language || "en",
      wordTimestamps: options.wordTimestamps ?? true
    })
  });

  if (!response.ok) {
    throw new Error(`Transcription API error: ${response.status}`);
  }

  onProgress?.({ status: "processing", progress: 30, message: "Processing audio..." });

  const data = await response.json();

  if (data.transcribe?.url) {
    // Fetch the transcription result
    onProgress?.({ status: "processing", progress: 60, message: "Fetching results..." });

    const resultResponse = await fetch(data.transcribe.url);
    if (!resultResponse.ok) {
      throw new Error("Failed to fetch transcription results");
    }

    const result = await resultResponse.json();
    onProgress?.({ status: "completed", progress: 100, message: "Done!" });

    return parseTranscriptionResult(result, "external");
  }

  throw new Error("No transcription result URL received");
};

// Parse raw transcription data into standardized format
export const parseTranscriptionResult = (
  rawData: any,
  provider: TranscriptionProvider
): TranscriptionResult => {
  // Handle different formats from various APIs
  if (rawData.segments) {
    // Standard Whisper format
    return {
      text: rawData.text || rawData.segments.map((s: any) => s.text).join(" "),
      segments: rawData.segments.map((segment: any, index: number) => ({
        id: segment.id ?? index,
        text: segment.text,
        start: segment.start,
        end: segment.end,
        words: segment.words?.map((word: any) => ({
          word: word.word || word.text,
          start: word.start,
          end: word.end,
          confidence: word.confidence
        }))
      })),
      language: rawData.language || "en",
      duration: rawData.duration || 0,
      provider
    };
  }

  // Handle simple text response
  if (typeof rawData === "string") {
    return {
      text: rawData,
      segments: [{ id: 0, text: rawData, start: 0, end: 0 }],
      language: "en",
      duration: 0,
      provider
    };
  }

  throw new Error("Unknown transcription result format");
};

// Generate captions from transcription
export interface CaptionStyle {
  maxWordsPerLine?: number;
  maxCharsPerLine?: number;
  maxDuration?: number; // max duration per caption in seconds
}

export const generateCaptionsFromTranscription = (
  result: TranscriptionResult,
  style: CaptionStyle = {}
): TranscriptionSegment[] => {
  const {
    maxWordsPerLine = 8,
    maxCharsPerLine = 40,
    maxDuration = 4
  } = style;

  const captions: TranscriptionSegment[] = [];
  let captionId = 0;

  for (const segment of result.segments) {
    if (!segment.words || segment.words.length === 0) {
      // No word-level timing, use segment as-is
      captions.push({ ...segment, id: captionId++ });
      continue;
    }

    let currentCaption: TranscriptionWord[] = [];
    let currentText = "";

    for (const word of segment.words) {
      const potentialText = currentText + (currentText ? " " : "") + word.word;
      const wordCount = currentCaption.length + 1;
      const duration = currentCaption.length > 0
        ? word.end - currentCaption[0].start
        : 0;

      const shouldBreak =
        wordCount > maxWordsPerLine ||
        potentialText.length > maxCharsPerLine ||
        duration > maxDuration;

      if (shouldBreak && currentCaption.length > 0) {
        // Save current caption
        captions.push({
          id: captionId++,
          text: currentText,
          start: currentCaption[0].start,
          end: currentCaption[currentCaption.length - 1].end,
          words: [...currentCaption]
        });

        // Start new caption
        currentCaption = [word];
        currentText = word.word;
      } else {
        currentCaption.push(word);
        currentText = potentialText;
      }
    }

    // Don't forget the last caption
    if (currentCaption.length > 0) {
      captions.push({
        id: captionId++,
        text: currentText,
        start: currentCaption[0].start,
        end: currentCaption[currentCaption.length - 1].end,
        words: currentCaption
      });
    }
  }

  return captions;
};

// Export to SRT format
export const exportToSRT = (segments: TranscriptionSegment[]): string => {
  const formatTime = (seconds: number): string => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    const ms = Math.floor((seconds % 1) * 1000);

    return `${hours.toString().padStart(2, "0")}:${minutes
      .toString()
      .padStart(2, "0")}:${secs.toString().padStart(2, "0")},${ms
      .toString()
      .padStart(3, "0")}`;
  };

  return segments
    .map(
      (segment, index) =>
        `${index + 1}\n${formatTime(segment.start)} --> ${formatTime(
          segment.end
        )}\n${segment.text}\n`
    )
    .join("\n");
};

// Export to VTT format
export const exportToVTT = (segments: TranscriptionSegment[]): string => {
  const formatTime = (seconds: number): string => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    const ms = Math.floor((seconds % 1) * 1000);

    return `${hours.toString().padStart(2, "0")}:${minutes
      .toString()
      .padStart(2, "0")}:${secs.toString().padStart(2, "0")}.${ms
      .toString()
      .padStart(3, "0")}`;
  };

  const cues = segments
    .map(
      (segment) =>
        `${formatTime(segment.start)} --> ${formatTime(segment.end)}\n${segment.text}`
    )
    .join("\n\n");

  return `WEBVTT\n\n${cues}`;
};

// Main transcription function with auto-fallback
export const transcribeAudio = async (
  audioUrl: string,
  provider: TranscriptionProvider = "auto",
  options: TranscriptionOptions = {},
  onProgress?: (progress: TranscriptionProgress) => void
): Promise<TranscriptionResult> => {
  if (provider === "auto" || provider === "external") {
    try {
      return await transcribeWithExternalAPI(audioUrl, options, onProgress);
    } catch (error) {
      if (provider === "auto") {
        console.warn("External transcription failed, no fallback available:", error);
      }
      throw error;
    }
  }

  throw new Error(`Unsupported transcription provider: ${provider}`);
};
