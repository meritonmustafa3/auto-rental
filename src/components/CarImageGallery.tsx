"use client";

import Image from "next/image";
import { useMemo, useState } from "react";

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?w=800&q=80";

export function CarImageGallery({
  images,
  alt,
  className = "",
  sizes = "(max-width: 768px) 100vw, 320px",
}: {
  images: string[];
  alt: string;
  className?: string;
  sizes?: string;
}) {
  const galleryImages = useMemo(
    () => (images.length > 0 ? images : [FALLBACK_IMAGE]),
    [images]
  );
  const [index, setIndex] = useState(0);
  const [failed, setFailed] = useState<Set<string>>(() => new Set());

  const visibleImages = galleryImages.filter((url) => !failed.has(url));
  const displayImages = visibleImages.length > 0 ? visibleImages : [FALLBACK_IMAGE];
  const count = displayImages.length;
  const safeIndex = index >= count ? 0 : index;
  const current = displayImages[safeIndex] ?? FALLBACK_IMAGE;

  function go(delta: number) {
    setIndex((prev) => (prev + delta + count) % count);
  }

  return (
    <div className={`group/gallery relative h-full w-full overflow-hidden ${className}`}>
      <Image
        key={current}
        src={current}
        alt={alt}
        fill
        className="object-cover transition duration-500"
        sizes={sizes}
        onError={() => {
          setFailed((prev) => {
            const next = new Set(prev);
            next.add(current);
            return next;
          });
          setIndex(0);
        }}
      />

      {count > 1 && (
        <>
          <button
            type="button"
            onClick={() => go(-1)}
            aria-label="Previous photo"
            className="absolute left-2 top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm transition hover:bg-black/75 md:opacity-0 md:group-hover/gallery:opacity-100"
          >
            ‹
          </button>
          <button
            type="button"
            onClick={() => go(1)}
            aria-label="Next photo"
            className="absolute right-2 top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm transition hover:bg-black/75 md:opacity-0 md:group-hover/gallery:opacity-100"
          >
            ›
          </button>

          <div className="absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 gap-1.5">
            {displayImages.map((_, i) => (
              <button
                key={i}
                type="button"
                aria-label={`Photo ${i + 1}`}
                onClick={() => setIndex(i)}
                className={`h-1.5 rounded-full transition ${
                  i === safeIndex ? "w-5 bg-white" : "w-1.5 bg-white/50 hover:bg-white/80"
                }`}
              />
            ))}
          </div>

          <span className="absolute bottom-3 right-3 z-10 rounded-md bg-black/60 px-2 py-0.5 text-[10px] font-medium text-white backdrop-blur-sm">
            {safeIndex + 1}/{count}
          </span>
        </>
      )}
    </div>
  );
}
