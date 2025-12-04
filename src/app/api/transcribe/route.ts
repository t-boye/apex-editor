// app/api/transcribe/route.ts
import { NextResponse } from "next/server";

/**
 * Free Speech-to-Text Transcription API Route
 * Uses Web Speech API (browser native) - 100% FREE!
 *
 * This endpoint provides metadata and instructions for client-side transcription.
 * The actual transcription happens in the browser using Web Speech API.
 */

// In-memory transcription job storage
const transcriptionJobs = new Map<string, {
  id: string;
  status: "pending" | "processing" | "completed" | "failed";
  text?: string;
  words?: Array<{ word: string; start: number; end: number; confidence: number }>;
  language?: string;
  duration?: number;
  error?: string;
  createdAt: number;
  completedAt?: number;
}>();

function generateId(): string {
  return `trans_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { audioUrl, language = "en-US", mode = "client" } = body;

    // Create a transcription job that will be processed client-side
    const jobId = generateId();

    const job = {
      id: jobId,
      status: "pending" as const,
      language,
      createdAt: Date.now(),
    };

    transcriptionJobs.set(jobId, job);

    // Return job info - actual transcription happens client-side
    return NextResponse.json({
      success: true,
      jobId,
      transcriptionMode: "client",
      message: "Transcription job created. Please use client-side Web Speech API.",
      instructions: {
        method: "Use free-transcription-service.ts for client-side transcription",
        features: [
          "No API costs",
          "Works with microphone input",
          "Real-time interim results",
          "27+ language support",
          "SRT and VTT export"
        ],
        supportedLanguages: [
          { code: "en-US", name: "English (US)" },
          { code: "en-GB", name: "English (UK)" },
          { code: "es-ES", name: "Spanish" },
          { code: "fr-FR", name: "French" },
          { code: "de-DE", name: "German" },
          { code: "it-IT", name: "Italian" },
          { code: "pt-BR", name: "Portuguese" },
          { code: "zh-CN", name: "Chinese" },
          { code: "ja-JP", name: "Japanese" },
          { code: "ko-KR", name: "Korean" },
        ]
      }
    }, { status: 200 });
  } catch (error) {
    console.error("Transcription error:", error);
    return NextResponse.json(
      { message: "Failed to create transcription job", error: String(error) },
      { status: 500 }
    );
  }
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { message: "id parameter is required" },
        { status: 400 }
      );
    }

    const job = transcriptionJobs.get(id);

    if (!job) {
      return NextResponse.json(
        { message: "Transcription job not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      id: job.id,
      status: job.status,
      text: job.text,
      words: job.words,
      language: job.language,
      duration: job.duration,
      error: job.error,
      createdAt: job.createdAt,
      completedAt: job.completedAt,
    }, { status: 200 });
  } catch (error) {
    console.error("Status error:", error);
    return NextResponse.json(
      { message: "Failed to get transcription status" },
      { status: 500 }
    );
  }
}

// Update transcription job status (called from client after Web Speech API completes)
export async function PUT(request: Request) {
  try {
    const { id, status, text, words, duration, error } = await request.json();

    const job = transcriptionJobs.get(id);
    if (!job) {
      return NextResponse.json(
        { message: "Transcription job not found" },
        { status: 404 }
      );
    }

    // Update job status
    if (status) job.status = status;
    if (text) job.text = text;
    if (words) job.words = words;
    if (duration) job.duration = duration;
    if (error) job.error = error;
    if (status === "completed" || status === "failed") {
      job.completedAt = Date.now();
    }

    transcriptionJobs.set(id, job);

    return NextResponse.json({ success: true, job }, { status: 200 });
  } catch (error) {
    console.error("Update error:", error);
    return NextResponse.json(
      { message: "Failed to update transcription status" },
      { status: 500 }
    );
  }
}

// Delete/cleanup transcription job
export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { message: "id parameter is required" },
        { status: 400 }
      );
    }

    transcriptionJobs.delete(id);

    return NextResponse.json({ success: true, message: "Transcription job deleted" }, { status: 200 });
  } catch (error) {
    console.error("Delete error:", error);
    return NextResponse.json(
      { message: "Failed to delete transcription job" },
      { status: 500 }
    );
  }
}
