"use client";

import React, { useRef, useState, useCallback, useEffect, useId } from "react";
import { UploadedReferenceImage } from "@/data/custom-order";
import { ImagePlus, Plus, AlertCircle, X } from "lucide-react";
import {
  ALLOWED_REFERENCE_TYPES,
  MAX_REFERENCE_BYTES,
  MAX_REFERENCE_FILES,
  type AllowedReferenceType,
} from "@/lib/custom-order-validation";
import { cn } from "@/lib/utils";

export interface ReferenceUploaderProps {
  images: UploadedReferenceImage[];
  onChange: (images: UploadedReferenceImage[]) => void;
  maxFiles?: number;
  maxSizeBytes?: number; // default 10MB
  disabled?: boolean;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function ReferenceUploader({
  images,
  onChange,
  maxFiles = MAX_REFERENCE_FILES,
  maxSizeBytes = MAX_REFERENCE_BYTES,
  disabled = false,
}: ReferenceUploaderProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const inputId = useId();
  const hintId = `${inputId}-hint`;

  // Clean up object URLs when images change or component unmounts
  const imagesRef = useRef(images);
  useEffect(() => {
    imagesRef.current = images;
  }, [images]);

  useEffect(() => {
    return () => {
      imagesRef.current.forEach((img) => {
        if (img.previewUrl.startsWith("blob:")) {
          URL.revokeObjectURL(img.previewUrl);
        }
      });
    };
  }, []);

  const handleProcessFiles = useCallback(
    (files: FileList | File[]) => {
      if (disabled) return;
      setErrorMessage(null);
      const newImages: UploadedReferenceImage[] = [];
      const fileArray = Array.from(files);

      if (images.length + fileArray.length > maxFiles) {
        setErrorMessage(`You can upload up to ${maxFiles} reference images in total.`);
        return;
      }

      for (const file of fileArray) {
        if (!ALLOWED_REFERENCE_TYPES.includes(file.type as AllowedReferenceType)) {
          setErrorMessage(`"${file.name}" needs to be a JPG, PNG, WebP, HEIC or GIF.`);
          continue;
        }

        if (file.size === 0) {
          setErrorMessage(`"${file.name}" is empty.`);
          continue;
        }

        // Validation: size
        if (file.size > maxSizeBytes) {
          setErrorMessage(
            `"${file.name}" is larger than the ${formatBytes(maxSizeBytes)} limit.`
          );
          continue;
        }

        const previewUrl = URL.createObjectURL(file);
        newImages.push({
          id: `ref-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`,
          file,
          previewUrl,
          name: file.name,
          sizeFormatted: formatBytes(file.size),
        });
      }

      if (newImages.length > 0) {
        onChange([...images, ...newImages]);
      }
    },
    [disabled, images, maxFiles, maxSizeBytes, onChange]
  );

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleProcessFiles(e.target.files);
      // Reset input value so re-selecting the same file fires change
      e.target.value = "";
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!disabled) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleProcessFiles(e.dataTransfer.files);
    }
  };

  const handleRemove = (id: string, e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
      e.preventDefault();
    }
    const target = images.find((img) => img.id === id);
    if (target && target.previewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(target.previewUrl);
    }
    onChange(images.filter((img) => img.id !== id));
  };

  const handleClearAll = (e: React.MouseEvent) => {
    e.preventDefault();
    images.forEach((img) => {
      if (img.previewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(img.previewUrl);
      }
    });
    onChange([]);
  };

  const isMaxReached = images.length >= maxFiles;
  const canBrowse = !disabled && !isMaxReached;

  return (
    <div className="flex w-full flex-col gap-3 text-left">
      <input
        ref={fileInputRef}
        id={inputId}
        type="file"
        multiple
        accept={ALLOWED_REFERENCE_TYPES.join(",")}
        disabled={disabled}
        onChange={handleFileInputChange}
        className="sr-only"
        aria-label="Add inspiration photos"
        tabIndex={-1}
      />

      {images.length === 0 ? (
        <div
          onClick={() => canBrowse && fileInputRef.current?.click()}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          role="button"
          tabIndex={canBrowse ? 0 : -1}
          aria-disabled={!canBrowse}
          aria-describedby={hintId}
          onKeyDown={(e) => {
            if ((e.key === "Enter" || e.key === " ") && canBrowse) {
              e.preventDefault();
              fileInputRef.current?.click();
            }
          }}
          className={cn(
            "flex min-h-36 flex-col items-center justify-center gap-3 rounded-2xl border border-dashed p-6 text-center transition-colors duration-150 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/20",
            isDragging ? "border-accent bg-accent-subtle/60" : "border-border bg-surface-subtle/50 hover:border-accent/60",
            canBrowse ? "cursor-pointer" : "cursor-default opacity-75",
          )}
        >
          <span className="grid size-11 place-items-center rounded-full bg-accent-subtle text-accent">
            <ImagePlus className="size-5" aria-hidden="true" />
          </span>
          <span className="flex flex-col gap-1">
            <span className="text-sm font-medium text-foreground">
              <span className="sm:hidden">Tap to add photos</span>
              <span className="hidden sm:inline">Drop photos here or click to choose</span>
            </span>
            <span id={hintId} className="text-xs text-muted-foreground">
              Screenshots, Pinterest saves, sketches — up to {maxFiles} images, {formatBytes(maxSizeBytes)} each.
            </span>
          </span>
        </div>
      ) : (
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={cn(
            "rounded-2xl border p-3 transition-colors duration-150",
            isDragging ? "border-accent bg-accent-subtle/60" : "border-border bg-surface-subtle/40",
          )}
        >
          <ul className="grid grid-cols-3 gap-2.5 sm:grid-cols-4" aria-label="Attached photos">
            {images.map((img, index) => (
              <li key={img.id} className="relative aspect-square overflow-hidden rounded-xl border border-border bg-surface">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={img.previewUrl}
                  alt={`Inspiration photo ${index + 1}: ${img.name}`}
                  className="size-full object-cover"
                />
                <button
                  type="button"
                  onClick={(e) => handleRemove(img.id, e)}
                  disabled={disabled}
                  aria-label={`Remove photo ${index + 1} (${img.name})`}
                  className="absolute right-1 top-1 grid size-9 place-items-center rounded-full bg-background/85 text-foreground shadow-soft backdrop-blur-sm transition-colors hover:bg-danger hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              </li>
            ))}
            {!isMaxReached && (
              <li>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={disabled}
                  className="flex aspect-square w-full flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-border bg-surface text-muted-foreground transition-colors hover:border-accent/60 hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <Plus className="size-5" aria-hidden="true" />
                  <span className="text-xs font-medium">Add more</span>
                </button>
              </li>
            )}
          </ul>
          <div className="flex items-center justify-between gap-3 px-1 pt-3 text-xs text-muted-foreground">
            <span aria-live="polite">
              {images.length} of {maxFiles} photos
            </span>
            {images.length > 1 && (
              <button
                type="button"
                onClick={handleClearAll}
                disabled={disabled}
                className="min-h-9 rounded-full px-2 font-medium hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                Remove all
              </button>
            )}
          </div>
        </div>
      )}

      {errorMessage && (
        <p role="alert" className="flex items-start gap-2 rounded-xl bg-danger-subtle px-3 py-2.5 text-sm text-danger">
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{errorMessage}</span>
        </p>
      )}
    </div>
  );
}
