import { NextResponse } from "next/server";

/**
 * Free Render API Route
 * Uses client-side rendering with Canvas/MediaRecorder
 * No external API costs!
 */

// In-memory render job storage (for production, use Redis or database)
const renderJobs = new Map<string, {
  id: string;
  status: "pending" | "processing" | "completed" | "failed";
  progress: number;
  outputUrl?: string;
  error?: string;
  createdAt: number;
  completedAt?: number;
  renderMode: "client" | "server";
}>();

function generateId(): string {
  return `render_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    // Create a render job that will be processed client-side
    const jobId = generateId();

    const job = {
      id: jobId,
      status: "pending" as const,
      progress: 0,
      createdAt: Date.now(),
      renderMode: "client" as const,
      // Store composition data for the job
      composition: body,
    };

    renderJobs.set(jobId, job);

    // Return job info - actual rendering happens client-side
    return NextResponse.json({
      success: true,
      jobId,
      renderMode: "client",
      message: "Render job created. Please use client-side rendering.",
      instructions: {
        method: "Use the free-render-service.ts for client-side rendering",
        features: [
          "No API costs",
          "Works offline",
          "WebM output with VP9 codec",
          "MP4 output where supported",
          "Configurable quality presets"
        ]
      }
    }, { status: 200 });
  } catch (error) {
    console.error("Render error:", error);
    return NextResponse.json(
      { message: "Failed to create render job", error: String(error) },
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

    const job = renderJobs.get(id);

    if (!job) {
      return NextResponse.json(
        { message: "Render job not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      id: job.id,
      status: job.status,
      progress: job.progress,
      outputUrl: job.outputUrl,
      error: job.error,
      renderMode: job.renderMode,
      createdAt: job.createdAt,
      completedAt: job.completedAt,
    }, { status: 200 });
  } catch (error) {
    console.error("Status error:", error);
    return NextResponse.json(
      { message: "Failed to get render status" },
      { status: 500 }
    );
  }
}

// Update render job status (called from client)
export async function PUT(request: Request) {
  try {
    const { id, status, progress, outputUrl, error } = await request.json();

    const job = renderJobs.get(id);
    if (!job) {
      return NextResponse.json(
        { message: "Render job not found" },
        { status: 404 }
      );
    }

    // Update job status
    if (status) job.status = status;
    if (progress !== undefined) job.progress = progress;
    if (outputUrl) job.outputUrl = outputUrl;
    if (error) job.error = error;
    if (status === "completed" || status === "failed") {
      job.completedAt = Date.now();
    }

    renderJobs.set(id, job);

    return NextResponse.json({ success: true, job }, { status: 200 });
  } catch (error) {
    console.error("Update error:", error);
    return NextResponse.json(
      { message: "Failed to update render status" },
      { status: 500 }
    );
  }
}

// Delete/cleanup render job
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

    renderJobs.delete(id);

    return NextResponse.json({ success: true, message: "Render job deleted" }, { status: 200 });
  } catch (error) {
    console.error("Delete error:", error);
    return NextResponse.json(
      { message: "Failed to delete render job" },
      { status: 500 }
    );
  }
}
