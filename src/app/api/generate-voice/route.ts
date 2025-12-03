import { NextRequest, NextResponse } from "next/server";

export const runtime = "edge";

interface GenerateVoiceRequest {
  text: string;
  voiceId: string;
  provider?: "local" | "elevenlabs" | "auto";
  options?: {
    speed?: number;
    pitch?: number;
    volume?: number;
  };
}

// ElevenLabs voice generation
async function generateWithElevenLabs(
  text: string,
  voiceId: string,
  apiKey: string
): Promise<{ audioUrl: string; duration: number }> {
  const response = await fetch(
    `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`,
    {
      method: "POST",
      headers: {
        Accept: "audio/mpeg",
        "Content-Type": "application/json",
        "xi-api-key": apiKey
      },
      body: JSON.stringify({
        text,
        model_id: "eleven_monolingual_v1",
        voice_settings: {
          stability: 0.5,
          similarity_boost: 0.75,
          style: 0,
          use_speaker_boost: true
        }
      })
    }
  );

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: { message: "Unknown error" } }));
    throw new Error(error.detail?.message || `ElevenLabs API error: ${response.status}`);
  }

  const audioBuffer = await response.arrayBuffer();
  const base64Audio = Buffer.from(audioBuffer).toString("base64");
  const audioUrl = `data:audio/mpeg;base64,${base64Audio}`;

  // Estimate duration (roughly 150 words per minute)
  const wordCount = text.split(/\s+/).length;
  const duration = (wordCount / 150) * 60 * 1000;

  return { audioUrl, duration };
}

// Mock local TTS for server-side (actual implementation would use a TTS library)
async function generateWithLocalTTS(
  text: string,
  voiceId: string
): Promise<{ audioUrl: string; duration: number }> {
  // In a real implementation, this would use a server-side TTS library
  // like Coqui TTS, Mozilla TTS, or pyttsx3

  // For now, return a placeholder that the client can handle
  const wordCount = text.split(/\s+/).length;
  const duration = (wordCount / 150) * 60 * 1000;

  return {
    audioUrl: "", // Client will use browser TTS
    duration
  };
}

export async function POST(request: NextRequest) {
  try {
    const body: GenerateVoiceRequest = await request.json();
    const { text, voiceId, provider = "auto", options } = body;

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

    // Check for ElevenLabs API key
    const elevenLabsKey = process.env.ELEVENLABS_API_KEY;

    let result: { audioUrl: string; duration: number };
    let usedProvider: string;

    // Determine which provider to use
    if (provider === "elevenlabs" || (provider === "auto" && elevenLabsKey)) {
      if (!elevenLabsKey) {
        return NextResponse.json(
          { error: "ElevenLabs API key not configured" },
          { status: 400 }
        );
      }

      try {
        result = await generateWithElevenLabs(text, voiceId, elevenLabsKey);
        usedProvider = "elevenlabs";
      } catch (error) {
        if (provider === "auto") {
          // Fallback to local
          result = await generateWithLocalTTS(text, voiceId);
          usedProvider = "local";
        } else {
          throw error;
        }
      }
    } else {
      result = await generateWithLocalTTS(text, voiceId);
      usedProvider = "local";
    }

    return NextResponse.json({
      success: true,
      audioUrl: result.audioUrl,
      duration: result.duration,
      provider: usedProvider,
      text: text.substring(0, 100) + (text.length > 100 ? "..." : "")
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
