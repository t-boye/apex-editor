import { NextRequest, NextResponse } from "next/server";

// Store for tracking voice-over generation jobs
const voiceOverJobs = new Map<string, {
  status: "pending" | "processing" | "completed" | "failed";
  progress: number;
  audioUrl?: string;
  duration?: number;
  error?: string;
  createdAt: number;
}>();

// Clean up old jobs periodically
setInterval(() => {
  const now = Date.now();
  const maxAge = 30 * 60 * 1000; // 30 minutes

  for (const [id, job] of voiceOverJobs.entries()) {
    if (now - job.createdAt > maxAge) {
      voiceOverJobs.delete(id);
    }
  }
}, 5 * 60 * 1000); // Check every 5 minutes

function generateJobId(): string {
  return `vo_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

interface VoiceOverRequest {
  text: string;
  voiceId: string;
  options?: {
    speed?: number;
    pitch?: number;
    splitBySentence?: boolean;
  };
}

export async function POST(request: NextRequest) {
  try {
    const body: VoiceOverRequest = await request.json();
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

    // Create a job
    const jobId = generateJobId();

    voiceOverJobs.set(jobId, {
      status: "pending",
      progress: 0,
      createdAt: Date.now()
    });

    // Start async processing
    processVoiceOver(jobId, text, voiceId, options);

    return NextResponse.json({
      success: true,
      jobId,
      message: "Voice-over generation started"
    });
  } catch (error) {
    console.error("Voice-over error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to start voice-over generation" },
      { status: 500 }
    );
  }
}

async function processVoiceOver(
  jobId: string,
  text: string,
  voiceId: string,
  options?: VoiceOverRequest["options"]
) {
  const job = voiceOverJobs.get(jobId);
  if (!job) return;

  try {
    job.status = "processing";
    job.progress = 10;

    // Check for ElevenLabs API key
    const elevenLabsKey = process.env.ELEVENLABS_API_KEY;

    if (elevenLabsKey) {
      // Split text into chunks if it's long
      const maxChunkLength = 5000;
      const chunks: string[] = [];

      if (text.length > maxChunkLength) {
        const sentences = text.match(/[^.!?]+[.!?]+/g) || [text];
        let currentChunk = "";

        for (const sentence of sentences) {
          if ((currentChunk + sentence).length > maxChunkLength) {
            if (currentChunk) chunks.push(currentChunk.trim());
            currentChunk = sentence;
          } else {
            currentChunk += sentence;
          }
        }
        if (currentChunk) chunks.push(currentChunk.trim());
      } else {
        chunks.push(text);
      }

      const audioBuffers: ArrayBuffer[] = [];
      let totalDuration = 0;

      for (let i = 0; i < chunks.length; i++) {
        const chunk = chunks[i];
        job.progress = 10 + ((i / chunks.length) * 80);

        const response = await fetch(
          `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`,
          {
            method: "POST",
            headers: {
              Accept: "audio/mpeg",
              "Content-Type": "application/json",
              "xi-api-key": elevenLabsKey
            },
            body: JSON.stringify({
              text: chunk,
              model_id: "eleven_monolingual_v1",
              voice_settings: {
                stability: 0.5,
                similarity_boost: 0.75
              }
            })
          }
        );

        if (!response.ok) {
          throw new Error(`ElevenLabs API error: ${response.status}`);
        }

        const buffer = await response.arrayBuffer();
        audioBuffers.push(buffer);

        // Estimate duration
        const wordCount = chunk.split(/\s+/).length;
        totalDuration += (wordCount / 150) * 60 * 1000;
      }

      // Combine audio buffers
      const totalLength = audioBuffers.reduce((sum, buf) => sum + buf.byteLength, 0);
      const combined = new Uint8Array(totalLength);
      let offset = 0;

      for (const buffer of audioBuffers) {
        combined.set(new Uint8Array(buffer), offset);
        offset += buffer.byteLength;
      }

      const base64Audio = Buffer.from(combined).toString("base64");
      const audioUrl = `data:audio/mpeg;base64,${base64Audio}`;

      job.status = "completed";
      job.progress = 100;
      job.audioUrl = audioUrl;
      job.duration = totalDuration;
    } else {
      // No API key - use placeholder for local processing
      job.progress = 50;

      // Simulate processing time
      await new Promise(resolve => setTimeout(resolve, 1000));

      const wordCount = text.split(/\s+/).length;
      const duration = (wordCount / 150) * 60 * 1000;

      job.status = "completed";
      job.progress = 100;
      job.audioUrl = ""; // Client will use browser TTS
      job.duration = duration;
    }
  } catch (error) {
    job.status = "failed";
    job.error = error instanceof Error ? error.message : "Unknown error";
    console.error("Voice-over processing error:", error);
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const jobId = searchParams.get("jobId");

  if (!jobId) {
    return NextResponse.json(
      { error: "Job ID is required" },
      { status: 400 }
    );
  }

  const job = voiceOverJobs.get(jobId);

  if (!job) {
    return NextResponse.json(
      { error: "Job not found" },
      { status: 404 }
    );
  }

  return NextResponse.json({
    jobId,
    status: job.status,
    progress: job.progress,
    audioUrl: job.audioUrl,
    duration: job.duration,
    error: job.error
  });
}
