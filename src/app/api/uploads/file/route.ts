import { NextRequest, NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import path from "path";

export async function PUT(request: NextRequest) {
  try {
    const url = new URL(request.url);
    const filePath = url.searchParams.get("path");

    if (!filePath) {
      return NextResponse.json(
        { error: "File path is required" },
        { status: 400 }
      );
    }

    // Get the file data from the request body
    const fileBuffer = await request.arrayBuffer();
    const buffer = Buffer.from(fileBuffer);

    // Construct the full file path
    const fullPath = path.join(process.cwd(), "public", filePath);
    const dirPath = path.dirname(fullPath);

    // Ensure directory exists
    await mkdir(dirPath, { recursive: true });

    // Write the file
    await writeFile(fullPath, buffer);

    return NextResponse.json({
      success: true,
      path: filePath
    });
  } catch (error) {
    console.error("Error in file upload route:", error);
    return NextResponse.json(
      {
        error: "Internal server error",
        details: error instanceof Error ? error.message : String(error)
      },
      { status: 500 }
    );
  }
}

// Also support POST for flexibility
export async function POST(request: NextRequest) {
  return PUT(request);
}
