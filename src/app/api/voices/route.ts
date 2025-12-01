import { NextRequest, NextResponse } from "next/server";

// Mock voices data for when external API is not available
const mockVoices = [
  {
    id: "voice_1",
    name: "Emma",
    language: "English",
    gender: "female",
    preview_url: null,
    description: "Warm and friendly voice"
  },
  {
    id: "voice_2",
    name: "James",
    language: "English",
    gender: "male",
    preview_url: null,
    description: "Professional and clear voice"
  },
  {
    id: "voice_3",
    name: "Sofia",
    language: "Spanish",
    gender: "female",
    preview_url: null,
    description: "Energetic and expressive voice"
  },
  {
    id: "voice_4",
    name: "Lucas",
    language: "French",
    gender: "male",
    preview_url: null,
    description: "Smooth and sophisticated voice"
  },
  {
    id: "voice_5",
    name: "Yuki",
    language: "Japanese",
    gender: "female",
    preview_url: null,
    description: "Gentle and melodic voice"
  }
];

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { limit = 20, page = 1, query = {} } = body;

    // Try external API first
    try {
      const response = await fetch(
        "https://dubbing-152153811339.us-central1.run.app/search-voices",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            limit,
            page,
            query
          })
        }
      );

      if (response.ok) {
        const data = await response.json();
        return NextResponse.json(data);
      }
    } catch (externalError) {
      console.log("External voice API not available, using mock data");
    }

    // Return mock data when external API is not available
    let filteredVoices = [...mockVoices];

    // Apply filters
    if (query.languages && query.languages.length > 0) {
      filteredVoices = filteredVoices.filter((v) =>
        query.languages.some((lang: string) =>
          v.language.toLowerCase().includes(lang.toLowerCase())
        )
      );
    }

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
      message: "Using local mock voices. Connect to external API for more options."
    });
  } catch (error) {
    console.error("Error fetching voices:", error);
    return NextResponse.json(
      {
        voices: mockVoices,
        total: mockVoices.length,
        page: 1,
        limit: 20,
        error: "Failed to fetch voices, returning mock data"
      },
      { status: 200 }
    );
  }
}
