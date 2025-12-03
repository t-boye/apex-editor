/**
 * Multi-Cam Audio Sync Service
 * Synchronizes multiple video/audio clips using audio waveform correlation
 */

import { ISyncResult, SyncMethod, IAudioWaveformData } from "@/features/editor/interfaces/multicam";

interface AudioAnalysisResult {
  waveform: IAudioWaveformData;
  fingerprint: number[];
  loudnessProfile: number[];
}

/**
 * Extract audio data from a video/audio URL
 */
export const extractAudioData = async (
  url: string,
  onProgress?: (progress: number) => void
): Promise<AudioAnalysisResult> => {
  onProgress?.(0);

  // Create audio context for analysis
  const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();

  try {
    // Fetch the audio data
    onProgress?.(10);
    const response = await fetch(url);
    const arrayBuffer = await response.arrayBuffer();

    onProgress?.(30);

    // Decode the audio data
    const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);

    onProgress?.(50);

    // Get the audio samples (use first channel for analysis)
    const channelData = audioBuffer.getChannelData(0);
    const sampleRate = audioBuffer.sampleRate;
    const duration = audioBuffer.duration;

    // Calculate waveform peaks
    const peaksPerSecond = 100; // Resolution of waveform
    const totalPeaks = Math.ceil(duration * peaksPerSecond);
    const samplesPerPeak = Math.floor(channelData.length / totalPeaks);
    const peaks: number[] = [];

    for (let i = 0; i < totalPeaks; i++) {
      const start = i * samplesPerPeak;
      const end = Math.min(start + samplesPerPeak, channelData.length);

      let max = 0;
      for (let j = start; j < end; j++) {
        const absVal = Math.abs(channelData[j]);
        if (absVal > max) max = absVal;
      }
      peaks.push(max);
    }

    onProgress?.(70);

    // Calculate audio fingerprint for sync matching
    const fingerprint = calculateFingerprint(channelData, sampleRate);

    onProgress?.(85);

    // Calculate loudness profile (for visual sync aid)
    const loudnessProfile = calculateLoudnessProfile(channelData, sampleRate);

    onProgress?.(100);

    return {
      waveform: {
        peaks,
        duration: duration * 1000, // Convert to ms
        sampleRate
      },
      fingerprint,
      loudnessProfile
    };
  } finally {
    audioContext.close();
  }
};

/**
 * Calculate audio fingerprint for matching
 * Uses spectral centroid and energy in frequency bands
 */
const calculateFingerprint = (
  samples: Float32Array,
  sampleRate: number
): number[] => {
  const fingerprint: number[] = [];
  const windowSize = Math.floor(sampleRate * 0.1); // 100ms windows
  const hopSize = Math.floor(windowSize / 2);

  for (let i = 0; i < samples.length - windowSize; i += hopSize) {
    const window = samples.slice(i, i + windowSize);

    // Calculate RMS energy
    let energy = 0;
    for (let j = 0; j < window.length; j++) {
      energy += window[j] * window[j];
    }
    energy = Math.sqrt(energy / window.length);

    // Calculate zero crossing rate
    let zeroCrossings = 0;
    for (let j = 1; j < window.length; j++) {
      if ((window[j] >= 0 && window[j - 1] < 0) || (window[j] < 0 && window[j - 1] >= 0)) {
        zeroCrossings++;
      }
    }
    const zcr = zeroCrossings / window.length;

    // Combine into fingerprint value
    fingerprint.push(energy * 1000 + zcr);
  }

  return fingerprint;
};

/**
 * Calculate loudness profile in dB
 */
const calculateLoudnessProfile = (
  samples: Float32Array,
  sampleRate: number
): number[] => {
  const profile: number[] = [];
  const windowSize = Math.floor(sampleRate * 0.5); // 500ms windows
  const hopSize = Math.floor(windowSize / 4);

  for (let i = 0; i < samples.length - windowSize; i += hopSize) {
    const window = samples.slice(i, i + windowSize);

    // Calculate RMS
    let sum = 0;
    for (let j = 0; j < window.length; j++) {
      sum += window[j] * window[j];
    }
    const rms = Math.sqrt(sum / window.length);

    // Convert to dB
    const db = rms > 0 ? 20 * Math.log10(rms) : -100;
    profile.push(db);
  }

  return profile;
};

/**
 * Find the offset between two audio fingerprints using cross-correlation
 */
const crossCorrelate = (
  fp1: number[],
  fp2: number[],
  maxOffset: number
): { offset: number; confidence: number } => {
  let bestOffset = 0;
  let bestCorrelation = -Infinity;

  // Try different offsets
  for (let offset = -maxOffset; offset <= maxOffset; offset++) {
    let correlation = 0;
    let count = 0;

    for (let i = 0; i < fp1.length; i++) {
      const j = i + offset;
      if (j >= 0 && j < fp2.length) {
        correlation += fp1[i] * fp2[j];
        count++;
      }
    }

    if (count > 0) {
      correlation /= count;

      if (correlation > bestCorrelation) {
        bestCorrelation = correlation;
        bestOffset = offset;
      }
    }
  }

  // Normalize confidence to 0-1 range
  const confidence = Math.min(1, Math.max(0, bestCorrelation / 1000));

  return { offset: bestOffset, confidence };
};

/**
 * Synchronize multiple audio clips
 * Returns offsets relative to the first clip (reference)
 */
export const syncAudioClips = async (
  audioUrls: string[],
  method: SyncMethod = "audio",
  onProgress?: (progress: number, message: string) => void
): Promise<ISyncResult> => {
  if (audioUrls.length < 2) {
    return {
      success: false,
      offsets: {},
      confidence: 0,
      method,
      message: "Need at least 2 clips to sync"
    };
  }

  if (method === "manual") {
    // Manual sync returns zero offsets
    const offsets: Record<string, number> = {};
    audioUrls.forEach((_, index) => {
      offsets[`angle_${index}`] = 0;
    });
    return {
      success: true,
      offsets,
      confidence: 1,
      method,
      message: "Manual sync - adjust offsets manually"
    };
  }

  try {
    onProgress?.(0, "Analyzing audio...");

    // Analyze all clips
    const analyses: AudioAnalysisResult[] = [];
    for (let i = 0; i < audioUrls.length; i++) {
      onProgress?.(
        (i / audioUrls.length) * 60,
        `Analyzing clip ${i + 1} of ${audioUrls.length}...`
      );
      const analysis = await extractAudioData(audioUrls[i]);
      analyses.push(analysis);
    }

    onProgress?.(60, "Finding sync points...");

    // Use first clip as reference
    const reference = analyses[0];
    const offsets: Record<string, number> = { angle_0: 0 };
    let totalConfidence = 1;

    // Find offset for each subsequent clip
    for (let i = 1; i < analyses.length; i++) {
      onProgress?.(
        60 + ((i / (analyses.length - 1)) * 30),
        `Syncing clip ${i + 1}...`
      );

      const maxOffset = Math.floor(analyses[i].fingerprint.length * 0.5);
      const { offset, confidence } = crossCorrelate(
        reference.fingerprint,
        analyses[i].fingerprint,
        maxOffset
      );

      // Convert fingerprint index to milliseconds
      const offsetMs = offset * 50; // 50ms per fingerprint sample (based on window/hop)
      offsets[`angle_${i}`] = offsetMs;
      totalConfidence = Math.min(totalConfidence, confidence);
    }

    onProgress?.(95, "Finalizing...");

    const avgConfidence = totalConfidence;

    onProgress?.(100, "Done!");

    return {
      success: avgConfidence > 0.3,
      offsets,
      confidence: avgConfidence,
      method,
      message:
        avgConfidence > 0.7
          ? "High confidence sync"
          : avgConfidence > 0.4
          ? "Medium confidence - verify manually"
          : "Low confidence - consider manual adjustment"
    };
  } catch (error) {
    return {
      success: false,
      offsets: {},
      confidence: 0,
      method,
      message: error instanceof Error ? error.message : "Sync failed"
    };
  }
};

/**
 * Generate waveform visualization data
 */
export const generateWaveformData = async (
  url: string,
  targetPeaks: number = 200
): Promise<number[]> => {
  const analysis = await extractAudioData(url);
  const { peaks } = analysis.waveform;

  // Resample to target number of peaks
  if (peaks.length === targetPeaks) {
    return peaks;
  }

  const resampled: number[] = [];
  const ratio = peaks.length / targetPeaks;

  for (let i = 0; i < targetPeaks; i++) {
    const start = Math.floor(i * ratio);
    const end = Math.floor((i + 1) * ratio);

    let max = 0;
    for (let j = start; j < end && j < peaks.length; j++) {
      if (peaks[j] > max) max = peaks[j];
    }
    resampled.push(max);
  }

  return resampled;
};

/**
 * Detect transients (loud peaks) for visual sync reference
 */
export const detectTransients = (
  waveformData: number[],
  threshold: number = 0.7
): number[] => {
  const transients: number[] = [];
  const smoothed = smoothArray(waveformData, 3);

  for (let i = 1; i < smoothed.length - 1; i++) {
    if (
      smoothed[i] > threshold &&
      smoothed[i] > smoothed[i - 1] &&
      smoothed[i] > smoothed[i + 1]
    ) {
      transients.push(i);
    }
  }

  return transients;
};

/**
 * Smooth an array using moving average
 */
const smoothArray = (arr: number[], windowSize: number): number[] => {
  const result: number[] = [];
  const halfWindow = Math.floor(windowSize / 2);

  for (let i = 0; i < arr.length; i++) {
    let sum = 0;
    let count = 0;

    for (let j = i - halfWindow; j <= i + halfWindow; j++) {
      if (j >= 0 && j < arr.length) {
        sum += arr[j];
        count++;
      }
    }

    result.push(sum / count);
  }

  return result;
};
