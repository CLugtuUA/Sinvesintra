"use client";

import React from "react";
import { useAppearance } from "@/components/appearance/AppearanceProvider";

/**
 * Editorial divider driven by `--color-ornament`, adapting subtly between
 * Academic (archival registration rule) and Esoteric (geometric astrolabe mark).
 */
export function OrnamentRule({ className = "" }: { className?: string }) {
  const { state } = useAppearance();
  const isEsoteric = state.environment === "esoteric";

  return (
    <div className={`flex items-center gap-4 ${className}`} aria-hidden="true">
      <span className="h-px flex-1 bg-rule" />
      {isEsoteric ? (
        <svg
          width="36"
          height="18"
          viewBox="0 0 36 18"
          fill="none"
          className="shrink-0 text-ornament"
        >
          <circle cx="18" cy="9" r="6" stroke="currentColor" strokeWidth="1" />
          <path d="M18 1V17M10 9H26" stroke="currentColor" strokeWidth="0.9" />
          <polygon
            points="18,4 22,9 18,14 14,9"
            stroke="currentColor"
            strokeWidth="0.9"
            fill="none"
          />
        </svg>
      ) : (
        <svg
          width="28"
          height="14"
          viewBox="0 0 28 14"
          fill="none"
          className="shrink-0 text-ornament"
        >
          <path d="M2 7H26" stroke="currentColor" strokeWidth="1" />
          <rect
            x="11"
            y="4"
            width="6"
            height="6"
            transform="rotate(45 14 7)"
            stroke="currentColor"
            strokeWidth="1"
          />
        </svg>
      )}
      <span className="h-px flex-1 bg-rule" />
    </div>
  );
}

