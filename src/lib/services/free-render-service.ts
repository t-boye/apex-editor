/**
 * Free Rendering Service
 * Uses Remotion for client-side video rendering without external APIs
 */

export interface RenderJob {
  id: string;
  status: "pending" | "rendering" | "completed" | "error";
  progress: number;
  outputUrl?: string;
  error?: string;
  startTime: number;
  endTime?: number;
}

export interface RenderOptions {
  format: "mp4" | "webm" | "gif";
  quality: "draft" | "good" | "high" | "lossless";
  resolution: { width: number; height: number };
  fps: number;
  codec?: string;
  bitrate?: number;
}

export interface CompositionData {
  duration: number;
  fps: number;
  width: number;
  height: number;
  tracks: any[];
  trackItemsMap: Record<string, any>;
}

// Quality presets
const QUALITY_PRESETS: Record<string, { crf: number; bitrate: string }> = {
  draft: { crf: 32, bitrate: "1M" },
  good: { crf: 23, bitrate: "5M" },
  high: { crf: 18, bitrate: "15M" },
  lossless: { crf: 0, bitrate: "50M" },
};

// Render jobs storage
const renderJobs = new Map<string, RenderJob>();

function generateId(): string {
  return `render_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Client-side rendering using Canvas/MediaRecorder
 * Works in browser without external APIs
 */
export async function startClientRender(
  compositionData: CompositionData,
  options: RenderOptions,
  onProgress?: (progress: number) => void
): Promise<RenderJob> {
  const jobId = generateId();
  const job: RenderJob = {
    id: jobId,
    status: "pending",
    progress: 0,
    startTime: Date.now(),
  };

  renderJobs.set(jobId, job);

  try {
    job.status = "rendering";

    // Get the player canvas
    const canvas = document.querySelector("canvas#preview-canvas") as HTMLCanvasElement;
    if (!canvas) {
      throw new Error("Preview canvas not found");
    }

    // Create a new canvas at target resolution
    const outputCanvas = document.createElement("canvas");
    outputCanvas.width = options.resolution.width;
    outputCanvas.height = options.resolution.height;
    const ctx = outputCanvas.getContext("2d")!;

    // Setup MediaRecorder for video capture
    const stream = outputCanvas.captureStream(options.fps);

    // Determine mime type
    let mimeType = "video/webm";
    if (options.format === "mp4") {
      // Check if mp4 is supported
      if (MediaRecorder.isTypeSupported("video/mp4")) {
        mimeType = "video/mp4";
      } else if (MediaRecorder.isTypeSupported("video/webm;codecs=h264")) {
        mimeType = "video/webm;codecs=h264"; // Can be remuxed to mp4
      }
    }

    const chunks: Blob[] = [];
    const recorder = new MediaRecorder(stream, {
      mimeType,
      videoBitsPerSecond: options.bitrate || parseInt(QUALITY_PRESETS[options.quality].bitrate) * 1000000,
    });

    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) {
        chunks.push(e.data);
      }
    };

    const recordingComplete = new Promise<Blob>((resolve) => {
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: mimeType });
        resolve(blob);
      };
    });

    recorder.start();

    // Render frames
    const totalFrames = Math.ceil((compositionData.duration / 1000) * options.fps);
    const frameInterval = 1000 / options.fps;

    for (let frame = 0; frame < totalFrames; frame++) {
      // Draw current frame to output canvas
      ctx.drawImage(
        canvas,
        0,
        0,
        options.resolution.width,
        options.resolution.height
      );

      // Update progress
      const progress = Math.round((frame / totalFrames) * 100);
      job.progress = progress;
      onProgress?.(progress);

      // Wait for next frame
      await new Promise((resolve) => setTimeout(resolve, frameInterval));
    }

    // Stop recording
    recorder.stop();
    const blob = await recordingComplete;

    // Create download URL
    const outputUrl = URL.createObjectURL(blob);

    job.status = "completed";
    job.progress = 100;
    job.outputUrl = outputUrl;
    job.endTime = Date.now();

    return job;
  } catch (error) {
    job.status = "error";
    job.error = error instanceof Error ? error.message : "Rendering failed";
    throw error;
  }
}

/**
 * Simple frame-by-frame export using Canvas
 * Exports as image sequence or uses canvas capture
 */
export async function exportWithCanvas(
  playerRef: any,
  options: RenderOptions,
  onProgress?: (progress: number) => void
): Promise<string> {
  const jobId = generateId();

  try {
    // Get the composition element
    const compositionEl = document.querySelector("[data-remotion-composition]");
    if (!compositionEl) {
      throw new Error("Composition not found");
    }

    // Create canvas for rendering
    const canvas = document.createElement("canvas");
    canvas.width = options.resolution.width;
    canvas.height = options.resolution.height;
    const ctx = canvas.getContext("2d")!;

    // Setup media recorder
    const stream = canvas.captureStream(options.fps);

    // Add audio if available
    const audioEl = document.querySelector("audio, video") as HTMLMediaElement & { captureStream?: () => MediaStream };
    if (audioEl && audioEl.captureStream) {
      const audioStream = audioEl.captureStream();
      audioStream.getAudioTracks().forEach((track: MediaStreamTrack) => {
        stream.addTrack(track);
      });
    }

    let mimeType = "video/webm;codecs=vp9";
    if (options.format === "webm") {
      mimeType = "video/webm;codecs=vp9";
    }

    const chunks: Blob[] = [];
    const recorder = new MediaRecorder(stream, {
      mimeType,
      videoBitsPerSecond: options.bitrate || 8000000,
    });

    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) {
        chunks.push(e.data);
      }
    };

    // Start recording
    recorder.start(100); // Collect data every 100ms

    // Get player duration
    const duration = playerRef.current?.getDuration?.() || 30;
    const totalFrames = duration;

    // Seek through frames
    for (let frame = 0; frame < totalFrames; frame++) {
      playerRef.current?.seekTo(frame);

      // Wait a bit for render
      await new Promise((r) => setTimeout(r, 50));

      // Capture current state
      const sourceCanvas = document.querySelector("canvas") as HTMLCanvasElement;
      if (sourceCanvas) {
        ctx.drawImage(sourceCanvas, 0, 0, canvas.width, canvas.height);
      }

      onProgress?.(Math.round((frame / totalFrames) * 100));
    }

    // Stop recording
    recorder.stop();

    // Wait for final data
    await new Promise((r) => setTimeout(r, 500));

    // Create blob
    const blob = new Blob(chunks, { type: mimeType });
    const url = URL.createObjectURL(blob);

    return url;
  } catch (error) {
    console.error("Export failed:", error);
    throw error;
  }
}

/**
 * Get render job status
 */
export function getRenderJob(jobId: string): RenderJob | undefined {
  return renderJobs.get(jobId);
}

/**
 * Cancel a render job
 */
export function cancelRenderJob(jobId: string): boolean {
  const job = renderJobs.get(jobId);
  if (job && job.status === "rendering") {
    job.status = "error";
    job.error = "Cancelled by user";
    return true;
  }
  return false;
}

/**
 * Download rendered video
 */
export function downloadRender(job: RenderJob, filename: string): void {
  if (!job.outputUrl) {
    throw new Error("No output URL available");
  }

  const a = document.createElement("a");
  a.href = job.outputUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

/**
 * Clean up render job resources
 */
export function cleanupRenderJob(jobId: string): void {
  const job = renderJobs.get(jobId);
  if (job?.outputUrl) {
    URL.revokeObjectURL(job.outputUrl);
  }
  renderJobs.delete(jobId);
}

export default {
  startClientRender,
  exportWithCanvas,
  getRenderJob,
  cancelRenderJob,
  downloadRender,
  cleanupRenderJob,
};
