import { NextRequest, NextResponse } from "next/server";

/**
 * Free Text-to-Speech Voice Generation API Route
 * Uses Web Speech API (browser native) - 100% FREE!
 *
 * This endpoint provides metadata and instructions for client-side TTS.
 * The actual speech synthesis happens in the browser using Web Speech API.
 */

export const runtime = "edge";

interface GenerateVoiceRequest {
  text: string;
  voiceId: string;
  options?: {
    rate?: number; // 0.1 to 10
    pitch?: number; // 0 to 2
    volume?: number; // 0 to 1
  };
}

// In-memory TTS job storage
const ttsJobs = new Map<string, {
  id: string;
  status: "pending" | "processing" | "completed" | "failed";
  text: string;
  voiceId: string;
  options?: GenerateVoiceRequest["options"];
  duration?: number;
  error?: string;
  createdAt: number;
  completedAt?: number;
}>();

function generateId(): string {
  return `tts_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

export async function POST(request: NextRequest) {
  try {
    const body: GenerateVoiceRequest = await request.json();
    const { text, voiceId, options } = body;

    if (!text || !text.trim()) {
      return NextResponse.json(
        { error: "Text is required" },
        { status: 400 }
      );
    }

    if (!voiceId) {
      return NextResponse.json(
        { error: "Voice ID is required" },
        { status: 400 }
      );
    }

    // Create a TTS job that will be processed client-side
    const jobId = generateId();

    // Estimate duration (roughly 150 words per minute)
    const wordCount = text.split(/\s+/).length;
    const rate = options?.rate || 1;
    const estimatedDuration = (wordCount / (150 * rate)) * 60 * 1000;

    const job = {
      id: jobId,
      status: "pending" as const,
      text,
      voiceId,
      options,
      duration: estimatedDuration,
      createdAt: Date.now(),
    };

    ttsJobs.set(jobId, job);

    // Return job info - actual TTS happens client-side
    return NextResponse.json({
      success: true,
      jobId,
      provider: "web-speech-api",
      ttsMode: "client",
      duration: estimatedDuration,
      text: text.substring(0, 100) + (text.length > 100 ? "..." : ""),
      message: "Voice generation ready. Please use client-side Web Speech API.",
      instructions: {
        method: "Use free-tts-service.ts for client-side speech synthesis",
        features: [
          "No API costs",
          "Works offline after voice download",
          "Multiple voices per language",
          "Adjustable rate, pitch, and volume",
          "All browser voices available"
        ],
        usage: {
          import: "import { generateSpeech, getAvailableVoices } from '@/lib/services/free-tts-service'",
          example: "await generateSpeech({ text, voiceId, rate, pitch, volume })"
        }
      }
    });
  } catch (error) {
    console.error("Voice generation error:", error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Failed to generate voice"
      },
      { status: 500 }
    );
  }
}

// Get TTS job status
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { error: "id parameter is required" },
        { status: 400 }
      );
    }

    const job = ttsJobs.get(id);

    if (!job) {
      return NextResponse.json(
        { error: "TTS job not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      id: job.id,
      status: job.status,
      duration: job.duration,
      error: job.error,
      createdAt: job.createdAt,
      completedAt: job.completedAt,
    });
  } catch (error) {
    console.error("Status error:", error);
    return NextResponse.json(
      { error: "Failed to get TTS status" },
      { status: 500 }
    );
  }
}

// Update TTS job status (called from client after Web Speech API completes)
export async function PUT(request: NextRequest) {
  try {
    const { id, status, duration, error } = await request.json();

    const job = ttsJobs.get(id);
    if (!job) {
      return NextResponse.json(
        { error: "TTS job not found" },
        { status: 404 }
      );
    }

    // Update job status
    if (status) job.status = status;
    if (duration) job.duration = duration;
    if (error) job.error = error;
    if (status === "completed" || status === "failed") {
      job.completedAt = Date.now();
    }

    ttsJobs.set(id, job);

    return NextResponse.json({ success: true, job });
  } catch (error) {
    console.error("Update error:", error);
    return NextResponse.json(
      { error: "Failed to update TTS status" },
      { status: 500 }
    );
  }
}
