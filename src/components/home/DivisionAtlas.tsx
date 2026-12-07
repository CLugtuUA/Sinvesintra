"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowDownRight, ArrowRight } from "lucide-react";

export interface DivisionEntry {
  numeral: string;
  title: string;
  href: string;
  summary: string;
}

export function DivisionAtlas({ entries, actionLabel }: { entries: DivisionEntry[]; actionLabel: string }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const active = entries[activeIndex];

  if (!active) return null;

  return (
    <div className="division-atlas">
      <nav className="division-atlas-index" aria-label="Press divisions">
        {entries.map((entry, index) => {
          const isActive = index === activeIndex;
          return (
            <button
              key={entry.href}
              type="button"
              onClick={() => setActiveIndex(index)}
              aria-current={isActive ? "step" : undefined}
              aria-controls="division-atlas-feature"
              className={`division-atlas-item ${isActive ? "is-active" : ""}`}
            >
              <span className="division-atlas-number">{entry.numeral}</span>
              <span className="division-atlas-label">{entry.title}</span>
              <ArrowRight className="division-atlas-arrow" aria-hidden="true" />
            </button>
          );
        })}
      </nav>

      <article
        id="division-atlas-feature"
        data-psychedelic-card
        data-color-index={activeIndex % 4}
        className="division-atlas-feature"
        aria-live="polite"
      >
        <div className="division-atlas-coordinate" aria-hidden="true">
          <span>PRESS INDEX</span>
          <span>{String(activeIndex + 1).padStart(2, "0")} / {String(entries.length).padStart(2, "0")}</span>
        </div>
        <div key={active.href} className="division-atlas-copy">
          <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-ornament">
            Division {active.numeral}
          </p>
          <h3 className="mt-4 max-w-xl font-display text-4xl font-medium leading-[1.02] tracking-tight text-ink sm:text-6xl">
            {active.title}
          </h3>
          <p className="mt-5 max-w-lg font-serif text-base leading-relaxed text-ink-secondary sm:text-lg">
            {active.summary}
          </p>
          <Link href={active.href} className="division-atlas-cta">
            <span>{actionLabel}</span>
            <ArrowDownRight className="h-4 w-4" strokeWidth={1.5} />
          </Link>
        </div>
        <div className="division-atlas-mark" aria-hidden="true">
          <span>{active.numeral}</span>
        </div>
      </article>
    </div>
  );
}
