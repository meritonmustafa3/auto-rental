import { NextRequest, NextResponse } from "next/server";
import { get } from "@vercel/blob";
import { promises as fs } from "fs";
import path from "path";
import { isAdminAuthenticated } from "@/lib/auth";
import { isPrivateLicenseKey } from "@/lib/file-upload-urls";

const CONTENT_TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  pdf: "application/pdf",
};

function contentTypeForKey(key: string): string {
  const ext = key.split(".").pop()?.toLowerCase() ?? "";
  return CONTENT_TYPES[ext] ?? "application/octet-stream";
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ key: string[] }> }
) {
  const isAdmin = await isAdminAuthenticated();
  if (!isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { key: keyParts } = await params;
  const key = decodeURIComponent(keyParts.join("/"));

  if (!key || key.includes("..")) {
    return NextResponse.json({ error: "Invalid file key" }, { status: 400 });
  }

  try {
    if (isPrivateLicenseKey(key) && process.env.BLOB_READ_WRITE_TOKEN) {
      const result = await get(key, { access: "private" });
      if (!result?.stream) {
        return NextResponse.json({ error: "File not found" }, { status: 404 });
      }

      return new NextResponse(result.stream, {
        headers: {
          "Content-Type": result.blob.contentType ?? contentTypeForKey(key),
          "Content-Disposition": "inline",
          "Cache-Control": "private, no-store",
        },
      });
    }

    const localPath = path.join(process.cwd(), "public", "uploads", key);
    const file = await fs.readFile(localPath);
    return new NextResponse(file, {
      headers: {
        "Content-Type": contentTypeForKey(key),
        "Content-Disposition": "inline",
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return NextResponse.json({ error: "File not found" }, { status: 404 });
  }
}
