"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { LandmarkCard } from "./LandmarkCard";
import type { CountryRecord } from "@/types/country";

interface LandmarkGridProps {
  countries: CountryRecord[];
  initialTimestamp?: number;
}

const REGIONS = ["All", "Asia", "Europe", "Americas", "Africa", "Oceania"];

// Repeating editorial rhythm on a 12-column grid: 7+5, 4+4+4, 5+7.
const RHYTHM = [7, 5, 4, 4, 4, 5, 7];
const SPAN: Record<number, string> = {
  4: "lg:col-span-4",
  5: "lg:col-span-5",
  6: "lg:col-span-6",
  7: "lg:col-span-7",
  8: "lg:col-span-8",
  12: "lg:col-span-12",
};

/** Column spans for `count` cards, with the last row always filled. */
export function layoutSpans(count: number): number[] {
  const spans = Array.from({ length: count }, (_, i) => RHYTHM[i % RHYTHM.length]);
  let row = 0;
  let start = 0;
  spans.forEach((span, i) => {
    row += span;
    if (row >= 12) {
      row = 0;
      start = i + 1;
    }
  });
  const left = count - start;
  if (left === 1) spans[start] = 12;
  if (left === 2) spans[start] = spans[start + 1] = 6;
  return spans;
}

export function LandmarkGrid({ countries, initialTimestamp }: LandmarkGridProps) {
  const [region, setRegion] = useState("All");
  const filtered = region === "All" ? countries : countries.filter((c) => c.region === region);
  const spans = layoutSpans(filtered.length);

  return (
    <section aria-labelledby="collection-title">
      <div className="mb-10 flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 id="collection-title" className="text-5xl font-semibold leading-[0.95] tracking-[-0.03em] sm:text-7xl lg:text-8xl">
            Curated horizons
          </h2>
          <p className="mt-4 text-lg text-muted">
            {filtered.length} destinations, each photographed in the light it has right now.
          </p>
        </div>

        <div role="tablist" aria-label="Filter destinations by region" className="flex max-w-full gap-1 self-start overflow-x-auto rounded-full border border-line p-1 [scrollbar-width:none] lg:self-auto">
          {REGIONS.map((name) => {
            const active = region === name;
            return (
              <button
                key={name}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setRegion(name)}
                className={`relative shrink-0 rounded-full px-4 py-2 text-sm font-medium transition-colors ${active ? "text-canvas" : "text-muted hover:text-ink"}`}
              >
                {active ? (
                  <motion.span layoutId="region-pill" className="absolute inset-0 rounded-full bg-ink" transition={{ type: "spring", stiffness: 380, damping: 34 }} />
                ) : null}
                <span className="relative">{name}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-12 lg:gap-5">
        <AnimatePresence mode="popLayout" initial={false}>
          {filtered.map((country, i) => (
            <motion.div
              key={country.slug}
              layout
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              className={SPAN[spans[i]]}
            >
              <LandmarkCard
                country={country}
                initialTimestamp={initialTimestamp}
                className="h-[380px] sm:h-[440px] lg:h-[520px]"
                sizes={`(max-width: 768px) 100vw, (max-width: 1024px) 50vw, ${Math.round((spans[i] / 12) * 100)}vw`}
              />
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </section>
  );
}
