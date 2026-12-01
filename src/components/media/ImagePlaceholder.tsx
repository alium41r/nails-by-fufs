import React from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";

export type AspectRatio = "square" | "portrait" | "wide" | "classic" | "tall";

export interface ImagePlaceholderProps
  extends React.HTMLAttributes<HTMLDivElement> {
  ratio?: AspectRatio;
  label?: string;
  sublabel?: string;
  interactive?: boolean;
  /** Real image URL. When set, the photograph replaces the placeholder frame. */
  src?: string | null;
  /**
   * Accessible description of the photograph.
   *
   * Deliberately separate from `label`, which is the caption drawn on the *empty*
   * frame. Conflating the two made every owner-written "Photo description" a
   * no-op — the alt text came from the placeholder caption instead, so an image
   * that failed to load announced "Featured Hand Editorial" rather than the
   * description the owner had actually written.
   *
   * Falls back to `aria-label` and then `label`, so existing callers are unchanged.
   */
  alt?: string;
  sizes?: string;
  eager?: boolean;
}

export function ImagePlaceholder({
  className,
  ratio = "portrait",
  label = "Visual Archive",
  sublabel,
  interactive = false,
  src = null,
  alt,
  sizes = "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw",
  eager = false,
  ...props
}: ImagePlaceholderProps) {
  const ratioClasses: Record<AspectRatio, string> = {
    square: "aspect-square",
    portrait: "aspect-[4/5]",
    wide: "aspect-[16/9]",
    classic: "aspect-[3/2]",
    tall: "aspect-[9/16]",
  };

  return (
    <div
      className={cn(
        "relative isolate w-full overflow-hidden rounded-2xl bg-surface-subtle border border-border/60 flex flex-col items-center justify-center p-6 text-center select-none group",
        ratioClasses[ratio],
        interactive && "transition-[border-color,box-shadow] duration-300 hover:border-accent/50 hover:shadow-lift",
        className
      )}
      {...props}
    >
      {src ? (
        <Image
          src={src}
          alt={alt ?? (typeof props["aria-label"] === "string" ? props["aria-label"] : label)}
          fill
          sizes={sizes}
          unoptimized={!src.startsWith("/images/nails/")}
          className={cn("object-cover", interactive && "transition-transform duration-700 ease-out group-hover:scale-[1.04]")}
          loading={eager ? "eager" : "lazy"}
          fetchPriority={eager ? "high" : undefined}
        />
      ) : (
        <div className="flex flex-col items-center gap-2 max-w-[85%]">
          <span className="font-display text-lg text-muted-foreground">{label}</span>
          {sublabel && <span className="text-xs text-muted-foreground">{sublabel}</span>}
        </div>
      )}
    </div>
  );
}
