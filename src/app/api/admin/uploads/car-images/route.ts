import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { isAllowedCarImage, saveCarImageFile } from "@/lib/car-uploads";

export async function POST(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const entries = [...formData.getAll("files"), formData.get("file")].filter(
      (entry): entry is File => entry instanceof File && entry.size > 0
    );

    if (entries.length === 0) {
      return NextResponse.json({ error: "No image files provided" }, { status: 400 });
    }

    for (const file of entries) {
      if (!isAllowedCarImage(file)) {
        return NextResponse.json(
          { error: "Each image must be JPG, PNG, or WebP and under 8 MB" },
          { status: 400 }
        );
      }
    }

    const urls: string[] = [];
    for (const file of entries) {
      urls.push(await saveCarImageFile(file));
    }

    return NextResponse.json({ urls, url: urls[0] });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Upload failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
