import { NextRequest, NextResponse } from "next/server";

/**
 * Free Voices API Route
 * Uses Web Speech API (browser native) - 100% FREE!
 *
 * Returns a list of available voices that work with the Web Speech API.
 * These voices are available in all modern browsers.
 */

// Common voices available in most browsers
// The actual voice availability depends on the user's browser and OS
const webSpeechVoices = [
  // English voices
  {
    id: "web-speech-0-Microsoft-David",
    name: "Microsoft David",
    language: "English (US)",
    languageCode: "en-US",
    gender: "male",
    preview_url: null,
    description: "Clear American male voice",
    isLocal: true
  },
  {
    id: "web-speech-1-Microsoft-Zira",
    name: "Microsoft Zira",
    language: "English (US)",
    languageCode: "en-US",
    gender: "female",
    preview_url: null,
    description: "Clear American female voice",
    isLocal: true
  },
  {
    id: "web-speech-2-Google-US-English",
    name: "Google US English",
    language: "English (US)",
    languageCode: "en-US",
    gender: "neutral",
    preview_url: null,
    description: "Google's natural American voice",
    isLocal: false
  },
  {
    id: "web-speech-3-Google-UK-English-Female",
    name: "Google UK English Female",
    language: "English (UK)",
    languageCode: "en-GB",
    gender: "female",
    preview_url: null,
    description: "Google's British female voice",
    isLocal: false
  },
  {
    id: "web-speech-4-Google-UK-English-Male",
    name: "Google UK English Male",
    language: "English (UK)",
    languageCode: "en-GB",
    gender: "male",
    preview_url: null,
    description: "Google's British male voice",
    isLocal: false
  },
  // Spanish voices
  {
    id: "web-speech-5-Google-Espanol",
    name: "Google Espa\u00f1ol",
    language: "Spanish (Spain)",
    languageCode: "es-ES",
    gender: "female",
    preview_url: null,
    description: "Google's Spanish voice",
    isLocal: false
  },
  {
    id: "web-speech-6-Microsoft-Sabina",
    name: "Microsoft Sabina",
    language: "Spanish (Mexico)",
    languageCode: "es-MX",
    gender: "female",
    preview_url: null,
    description: "Microsoft's Mexican Spanish voice",
    isLocal: true
  },
  // French voices
  {
    id: "web-speech-7-Google-Francais",
    name: "Google Fran\u00e7ais",
    language: "French",
    languageCode: "fr-FR",
    gender: "female",
    preview_url: null,
    description: "Google's French voice",
    isLocal: false
  },
  {
    id: "web-speech-8-Microsoft-Julie",
    name: "Microsoft Julie",
    language: "French",
    languageCode: "fr-FR",
    gender: "female",
    preview_url: null,
    description: "Microsoft's French female voice",
    isLocal: true
  },
  // German voices
  {
    id: "web-speech-9-Google-Deutsch",
    name: "Google Deutsch",
    language: "German",
    languageCode: "de-DE",
    gender: "female",
    preview_url: null,
    description: "Google's German voice",
    isLocal: false
  },
  {
    id: "web-speech-10-Microsoft-Hedda",
    name: "Microsoft Hedda",
    language: "German",
    languageCode: "de-DE",
    gender: "female",
    preview_url: null,
    description: "Microsoft's German female voice",
    isLocal: true
  },
  // Italian voices
  {
    id: "web-speech-11-Google-Italiano",
    name: "Google Italiano",
    language: "Italian",
    languageCode: "it-IT",
    gender: "female",
    preview_url: null,
    description: "Google's Italian voice",
    isLocal: false
  },
  // Portuguese voices
  {
    id: "web-speech-12-Google-Portugues-Brasil",
    name: "Google Portugu\u00eas do Brasil",
    language: "Portuguese (Brazil)",
    languageCode: "pt-BR",
    gender: "female",
    preview_url: null,
    description: "Google's Brazilian Portuguese voice",
    isLocal: false
  },
  // Chinese voices
  {
    id: "web-speech-13-Google-Zhongwen",
    name: "Google \u4e2d\u6587",
    language: "Chinese (Simplified)",
    languageCode: "zh-CN",
    gender: "female",
    preview_url: null,
    description: "Google's Mandarin Chinese voice",
    isLocal: false
  },
  {
    id: "web-speech-14-Microsoft-Huihui",
    name: "Microsoft Huihui",
    language: "Chinese (Simplified)",
    languageCode: "zh-CN",
    gender: "female",
    preview_url: null,
    description: "Microsoft's Chinese female voice",
    isLocal: true
  },
  // Japanese voices
  {
    id: "web-speech-15-Google-Nihongo",
    name: "Google \u65e5\u672c\u8a9e",
    language: "Japanese",
    languageCode: "ja-JP",
    gender: "female",
    preview_url: null,
    description: "Google's Japanese voice",
    isLocal: false
  },
  {
    id: "web-speech-16-Microsoft-Haruka",
    name: "Microsoft Haruka",
    language: "Japanese",
    languageCode: "ja-JP",
    gender: "female",
    preview_url: null,
    description: "Microsoft's Japanese female voice",
    isLocal: true
  },
  // Korean voices
  {
    id: "web-speech-17-Google-Hangugeo",
    name: "Google \ud55c\uad6d\uc5b4",
    language: "Korean",
    languageCode: "ko-KR",
    gender: "female",
    preview_url: null,
    description: "Google's Korean voice",
    isLocal: false
  },
  // Russian voices
  {
    id: "web-speech-18-Google-Russkiy",
    name: "Google \u0420\u0443\u0441\u0441\u043a\u0438\u0439",
    language: "Russian",
    languageCode: "ru-RU",
    gender: "female",
    preview_url: null,
    description: "Google's Russian voice",
    isLocal: false
  },
  // Hindi voices
  {
    id: "web-speech-19-Google-Hindi",
    name: "Google \u0939\u093f\u0928\u094d\u0926\u0940",
    language: "Hindi",
    languageCode: "hi-IN",
    gender: "female",
    preview_url: null,
    description: "Google's Hindi voice",
    isLocal: false
  },
  // Arabic voices
  {
    id: "web-speech-20-Google-Arabic",
    name: "Google \u0627\u0644\u0639\u0631\u0628\u064a\u0629",
    language: "Arabic",
    languageCode: "ar-SA",
    gender: "male",
    preview_url: null,
    description: "Google's Arabic voice",
    isLocal: false
  }
];

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { limit = 20, page = 1, query = {} } = body;

    // Filter voices based on query
    let filteredVoices = [...webSpeechVoices];

    // Apply language filter
    if (query.languages && query.languages.length > 0) {
      filteredVoices = filteredVoices.filter((v) =>
        query.languages.some((lang: string) =>
          v.language.toLowerCase().includes(lang.toLowerCase()) ||
          v.languageCode.toLowerCase().includes(lang.toLowerCase())
        )
      );
    }

    // Apply gender filter
    if (query.genders && query.genders.length > 0) {
      filteredVoices = filteredVoices.filter((v) =>
        query.genders.includes(v.gender)
      );
    }

    // Pagination
    const startIndex = (page - 1) * limit;
    const paginatedVoices = filteredVoices.slice(startIndex, startIndex + limit);

    return NextResponse.json({
      voices: paginatedVoices,
      total: filteredVoices.length,
      page,
      limit,
      provider: "web-speech-api",
      message: "Free voices using Web Speech API. Actual availability depends on browser/OS.",
      instructions: {
        usage: "Use free-tts-service.ts to get actual browser voices with getAvailableVoices()",
        note: "Browser voices may differ from this list. Call getAvailableVoices() client-side for accurate list."
      }
    });
  } catch (error) {
    console.error("Error fetching voices:", error);
    return NextResponse.json(
      {
        voices: webSpeechVoices.slice(0, 10),
        total: webSpeechVoices.length,
        page: 1,
        limit: 20,
        error: "Failed to process request, returning default voices"
      },
      { status: 200 }
    );
  }
}

// GET endpoint to return all voices
export async function GET() {
  return NextResponse.json({
    voices: webSpeechVoices,
    total: webSpeechVoices.length,
    provider: "web-speech-api",
    message: "Free voices using Web Speech API"
  });
}
