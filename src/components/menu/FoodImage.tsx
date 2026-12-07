"use client";
/* eslint-disable @next/next/no-img-element -- images can be admin uploads served from /media or remote storage */

import { useState } from "react";
import { FlameIcon } from "@/components/ui/icons";

/**
 * Product photo with a designed fallback, so a missing or broken image never
 * shows a broken-image icon to customers.
 */
export function FoodImage({
  src,
  alt,
  className = "",
  sizes,
  priority = false,
  label,
}: {
  src: string | null;
  alt: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
  label?: string;
}) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    // A blank label marks small thumbnails: show just the mark, no caption.
    if (label === " ") {
      return (
        <div className={`grid place-items-center bg-[radial-gradient(circle_at_30%_25%,#3a1d16,#0b0c0f)] ${className}`} role="img" aria-label={alt}>
          <FlameIcon size={22} className="text-brand-red" />
        </div>
      );
    }
    return (
      <div
        className={`relative flex items-center justify-center overflow-hidden bg-[radial-gradient(120%_90%_at_30%_20%,#3a1d16_0%,#16120f_55%,#0b0c0f_100%)] text-cream ${className}`}
        role="img"
        aria-label={alt}
      >
        <div className="absolute inset-0 opacity-40 [background:radial-gradient(40%_35%_at_70%_80%,rgba(215,38,46,0.45),transparent_70%),radial-gradient(35%_30%_at_20%_30%,rgba(42,167,229,0.25),transparent_70%)]" />
        <div className="relative flex flex-col items-center gap-2 px-4 text-center">
          <FlameIcon size={28} className="text-brand-red" />
          <span className="display text-2xl leading-none sm:text-3xl">{label ?? alt}</span>
          <span className="eyebrow text-[0.6rem] text-cream/50">Fresh from the grill</span>
        </div>
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      sizes={sizes}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      fetchPriority={priority ? "high" : undefined}
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
    />
  );
}
