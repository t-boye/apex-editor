import { NextRequest, NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { nanoid } from "nanoid";

interface UploadUrlRequest {
  userId: string;
  urls: string[];
}

// Get content type from URL or extension
function getContentType(url: string): string {
  const urlPath = new URL(url).pathname;
  const ext = path.extname(urlPath).toLowerCase();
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
    ".svg": "image/svg+xml"
  };
  return mimeTypes[ext] || "application/octet-stream";
}

// Get file name from URL
function getFileName(url: string): string {
  try {
    const urlPath = new URL(url).pathname;
    const fileName = path.basename(urlPath);
    return fileName || `file-${nanoid(6)}`;
  } catch {
    return `file-${nanoid(6)}`;
  }
}

export async function POST(request: NextRequest) {
  try {
    const body: UploadUrlRequest = await request.json();
    const { userId, urls } = body;

    if (!userId) {
      return NextResponse.json(
        { error: "userId is required" },
        { status: 400 }
      );
    }

    if (!urls || !Array.isArray(urls) || urls.length === 0) {
      return NextResponse.json(
        { error: "urls array is required and must not be empty" },
        { status: 400 }
      );
    }

    // Create uploads directory if it doesn't exist
    const uploadsDir = path.join(process.cwd(), "public", "uploads", userId);
    await mkdir(uploadsDir, { recursive: true });

    // Download and save each URL
    const uploads = await Promise.all(
      urls.map(async (url) => {
        try {
          // Fetch the file from URL
          const response = await fetch(url);
          if (!response.ok) {
            throw new Error(`Failed to fetch URL: ${response.status}`);
          }

          const buffer = Buffer.from(await response.arrayBuffer());
          const originalFileName = getFileName(url);
          const uniqueId = nanoid(10);
          const ext = path.extname(originalFileName);
          const baseName = path.basename(originalFileName, ext);
          const uniqueFileName = `${baseName}-${uniqueId}${ext}`;
          const filePath = `/uploads/${userId}/${uniqueFileName}`;
          const fullPath = path.join(process.cwd(), "public", filePath);

          // Write the file
          await writeFile(fullPath, buffer);

          const contentType = response.headers.get("content-type") || getContentType(url);

          return {
            fileName: uniqueFileName,
            filePath: filePath,
            contentType: contentType,
            originalUrl: url,
            folder: userId,
            url: filePath
          };
        } catch (error) {
          console.error(`Error downloading URL ${url}:`, error);
          // Return null for failed downloads
          return null;
        }
      })
    );

    // Filter out failed downloads
    const successfulUploads = uploads.filter((upload) => upload !== null);

    return NextResponse.json({
      success: true,
      uploads: successfulUploads
    });
  } catch (error) {
    console.error("Error in upload URL route:", error);
    return NextResponse.json(
      {
        error: "Internal server error",
        details: error instanceof Error ? error.message : String(error)
      },
      { status: 500 }
    );
  }
}
