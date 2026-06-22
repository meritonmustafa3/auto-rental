import { promises as fs } from "fs";
import path from "path";

const MAX_FILE_SIZE = 8 * 1024 * 1024;

const IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const LICENSE_TYPES: Record<string, string> = {
  ...IMAGE_TYPES,
  "application/pdf": "pdf",
};

export function isAllowedCarImage(file: File): boolean {
  return isAllowedUpload(file, IMAGE_TYPES);
}

export function isAllowedUpload(
  file: File,
  allowed: Record<string, string>
): boolean {
  return file.type in allowed && file.size > 0 && file.size <= MAX_FILE_SIZE;
}

export async function saveUploadedFile(
  file: File,
  subdir: string,
  allowed: Record<string, string>
): Promise<string> {
  if (!isAllowedUpload(file, allowed)) {
    throw new Error("File type or size is not allowed");
  }

  const ext = allowed[file.type];
  const filename = `${crypto.randomUUID()}.${ext}`;
  const uploadDir = path.join(process.cwd(), "public", "uploads", subdir);
  const bytes = await file.arrayBuffer();

  await fs.mkdir(uploadDir, { recursive: true });
  await fs.writeFile(path.join(uploadDir, filename), Buffer.from(bytes));

  return `/uploads/${subdir}/${filename}`;
}

export async function saveCarImageFile(file: File): Promise<string> {
  try {
    return await saveUploadedFile(file, "cars", IMAGE_TYPES);
  } catch {
    throw new Error("Image must be JPG, PNG, or WebP and under 8 MB");
  }
}

export async function saveDriverLicenseFile(file: File): Promise<string> {
  try {
    return await saveUploadedFile(file, "licenses", LICENSE_TYPES);
  } catch {
    throw new Error("License must be JPG, PNG, WebP, or PDF and under 8 MB");
  }
}
