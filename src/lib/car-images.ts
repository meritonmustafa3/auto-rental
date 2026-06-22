import type { Car } from "./types";

const DEFAULT_GALLERIES: Record<string, string[]> = {
  "bmw-530i": [
    "https://images.unsplash.com/photo-1555215695-3004980ad54e?w=800&q=80",
    "https://images.unsplash.com/photo-1617814076367-b759c7d7e738?w=800&q=80",
    "https://images.unsplash.com/photo-1619767886558-efdc259cde1a?w=800&q=80",
  ],
  "mercedes-gle": [
    "https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?w=800&q=80",
    "https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?w=800&q=80&sat=-20",
    "https://images.unsplash.com/photo-1617814076367-b759c7d7e738?w=800&q=80",
  ],
  "audi-a4": [
    "https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?w=800&q=80",
    "https://images.unsplash.com/photo-1603584173870-7f23fdae1c82?w=800&q=80",
    "https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?w=800&q=80",
  ],
  "toyota-corolla": [
    "https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?w=800&q=80",
    "https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?w=800&q=80",
    "https://images.unsplash.com/photo-1552519507-da3b142c6e3d?w=800&q=80",
  ],
  "porsche-911": [
    "https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=800&q=80",
    "https://images.unsplash.com/photo-1614162692292-7ac56d7f7f1e?w=800&q=80",
    "https://images.unsplash.com/photo-1614200187526-dc4b9fbf0a08?w=800&q=80",
  ],
  "range-rover": [
    "https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?w=800&q=80",
    "https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?w=800&q=80",
    "https://images.unsplash.com/photo-1609521263047-f8f205293bb2?w=800&q=80",
  ],
};

export function parseImageUrls(text: string): string[] {
  return [...new Set(text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean))];
}

export function mergeCarImages(mainImage: string, extraImages: string[]): string[] {
  const main = mainImage.trim();
  const extra = extraImages.map((url) => url.trim()).filter(Boolean).filter((url) => url !== main);
  return [...new Set([...(main ? [main] : []), ...extra])];
}

export function buildCarImages(mainImage: string, extraImagesText: string): string[] {
  const main = mainImage.trim();
  const extra = parseImageUrls(extraImagesText).filter((url) => url !== main);
  return mergeCarImages(main, extra);
}

export function splitCarImagesForForm(images: string[]): {
  mainImage: string;
  extraImages: string;
} {
  if (images.length === 0) return { mainImage: "", extraImages: "" };
  return {
    mainImage: images[0],
    extraImages: formatImageUrls(images.slice(1)),
  };
}

export function formatImageUrls(images: string[]): string {
  return images.join("\n");
}

export function normalizeCarImages(
  car: Pick<Car, "id" | "image"> & { images?: string[] }
): Pick<Car, "image" | "images"> {
  const primary = car.image?.trim();
  const fromArray = (car.images ?? []).map((url) => url.trim()).filter(Boolean);
  let images = [...new Set([...(primary ? [primary] : []), ...fromArray])];

  if (images.length <= 1 && DEFAULT_GALLERIES[car.id]) {
    const shouldUseDefaults =
      images.length === 0 ||
      (images.length === 1 && images[0].includes("images.unsplash.com"));
    if (shouldUseDefaults) {
      images = DEFAULT_GALLERIES[car.id];
    }
  }

  if (images.length === 0) {
    images = [
      "https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?w=800&q=80",
    ];
  }

  return { image: images[0], images };
}

export function getCarImages(car: Pick<Car, "id" | "image" | "images">): string[] {
  if (car.images && car.images.length > 0) return car.images;
  if (car.image) return [car.image];
  const defaults = DEFAULT_GALLERIES[car.id];
  return defaults ?? [];
}
