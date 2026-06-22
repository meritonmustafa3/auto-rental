"use client";

import Image from "next/image";
import { useEffect, useMemo } from "react";
import { Field, inputClass } from "./AdminUi";

function PhotoPreview({
  src,
  alt,
  label,
}: {
  src: string;
  alt: string;
  label?: string;
}) {
  const isRemote = src.startsWith("http");

  return (
    <div className="relative h-24 w-full overflow-hidden rounded-lg border border-border bg-background">
      {isRemote ? (
        <Image src={src} alt={alt} fill className="object-cover" sizes="160px" />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={alt} className="h-full w-full object-cover" />
      )}
      {label && (
        <span className="absolute left-2 top-2 rounded bg-black/70 px-2 py-0.5 text-[10px] text-white">
          {label}
        </span>
      )}
    </div>
  );
}

export function CarPhotoFields({
  mainFile,
  extraFiles,
  existingMain,
  existingExtras = [],
  onMainFileChange,
  onExtraFilesChange,
  mainRequired = false,
  idPrefix = "car",
}: {
  mainFile: File | null;
  extraFiles: File[];
  existingMain?: string;
  existingExtras?: string[];
  onMainFileChange: (file: File | null) => void;
  onExtraFilesChange: (files: File[]) => void;
  mainRequired?: boolean;
  idPrefix?: string;
}) {
  const mainPreview = useMemo(() => {
    if (mainFile) return URL.createObjectURL(mainFile);
    return existingMain ?? null;
  }, [mainFile, existingMain]);

  const extraPreviews = useMemo(
    () =>
      extraFiles.map((file) => ({
        key: `${file.name}-${file.lastModified}-${file.size}`,
        src: URL.createObjectURL(file),
      })),
    [extraFiles]
  );

  useEffect(() => {
    return () => {
      if (mainFile && mainPreview?.startsWith("blob:")) {
        URL.revokeObjectURL(mainPreview);
      }
      for (const preview of extraPreviews) {
        URL.revokeObjectURL(preview.src);
      }
    };
  }, [mainFile, mainPreview, extraPreviews]);

  return (
    <div className="col-span-2 grid gap-4 md:grid-cols-2">
      <div className="space-y-3">
        <Field label={mainRequired ? "Main photo" : "Replace main photo"}>
          <input
            id={`${idPrefix}-main-photo`}
            className={inputClass}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            required={mainRequired && !existingMain}
            onChange={(e) => onMainFileChange(e.target.files?.[0] ?? null)}
          />
          <p className="mt-1.5 text-xs text-muted">
            JPG, PNG, or WebP · max 8 MB. Shown first in the gallery.
          </p>
        </Field>
        {mainPreview && (
          <PhotoPreview src={mainPreview} alt="Main car photo" label="Main" />
        )}
      </div>

      <div className="space-y-3">
        <Field label="Additional photos">
          <input
            id={`${idPrefix}-extra-photos`}
            className={inputClass}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            onChange={(e) => onExtraFilesChange(Array.from(e.target.files ?? []))}
          />
          <p className="mt-1.5 text-xs text-muted">
            Select one or more extra photos for the gallery.
          </p>
        </Field>

        {(existingExtras.length > 0 || extraPreviews.length > 0) && (
          <div className="grid grid-cols-2 gap-2">
            {existingExtras.map((src) => (
              <PhotoPreview key={src} src={src} alt="Existing car photo" label="Saved" />
            ))}
            {extraPreviews.map((preview) => (
              <PhotoPreview key={preview.key} src={preview.src} alt="New car photo" label="New" />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
