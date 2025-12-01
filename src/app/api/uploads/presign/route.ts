import { NextRequest, NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { nanoid } from "nanoid";

interface PresignRequest {
  userId: string;
  fileNames: string[];
}

// Get content type from file extension
function getContentType(fileName: string): string {
  const ext = path.extname(fileName).toLowerCase();
  const mimeTypes: Record<string, string> = {
    // Video
    ".mp4": "video/mp4",
    ".webm": "video/webm",
    ".mov": "video/quicktime",
    ".avi": "video/x-msvideo",
    ".mkv": "video/x-matroska",
    // Audio
    ".mp3": "audio/mpeg",
    ".wav": "audio/wav",
    ".ogg": "audio/ogg",
    ".m4a": "audio/mp4",
    ".aac": "audio/aac",
    // Images
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".gif": "image/gif",
    ".webp": "image/webp",
    ".svg": "image/svg+xml",
    // Documents
    ".pdf": "application/pdf",
    ".json": "application/json"
  };
  return mimeTypes[ext] || "application/octet-stream";
}

export async function POST(request: NextRequest) {
  try {
    const body: PresignRequest = await request.json();
    const { userId, fileNames } = body;

    if (!userId) {
      return NextResponse.json(
        { error: "userId is required" },
        { status: 400 }
      );
    }

    if (!fileNames || !Array.isArray(fileNames) || fileNames.length === 0) {
      return NextResponse.json(
        { error: "fileNames array is required and must not be empty" },
        { status: 400 }
      );
    }

    // Create uploads directory if it doesn't exist
    const uploadsDir = path.join(process.cwd(), "public", "uploads", userId);
    await mkdir(uploadsDir, { recursive: true });

    // Generate upload info for each file
    const uploads = fileNames.map((fileName) => {
      const uniqueId = nanoid(10);
      const ext = path.extname(fileName);
      const baseName = path.basename(fileName, ext);
      const uniqueFileName = `${baseName}-${uniqueId}${ext}`;
      const filePath = `/uploads/${userId}/${uniqueFileName}`;
      const contentType = getContentType(fileName);

      return {
        fileName: uniqueFileName,
        originalFileName: fileName,
        filePath: filePath,
        contentType: contentType,
        // For local uploads, the presignedUrl is our upload endpoint
        presignedUrl: `/api/uploads/file?path=${encodeURIComponent(filePath)}`,
        folder: userId,
        url: filePath
      };
    });

    return NextResponse.json({
      success: true,
      uploads: uploads
    });
  } catch (error) {
    console.error("Error in presign route:", error);
    return NextResponse.json(
      {
        error: "Internal server error",
        details: error instanceof Error ? error.message : String(error)
      },
      { status: 500 }
    );
  }
}
