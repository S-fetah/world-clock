"use client";

import { useMemo, useState } from "react";
import { motion } from "motion/react";
import { LandmarkCard } from "./LandmarkCard";
import type { CountryRecord } from "@/types/country";

interface LandmarkGridProps {
  countries: CountryRecord[];
  initialTimestamp?: number;
}

const REGIONS = ["All", "Asia", "Europe", "Americas", "Africa", "Oceania"];

export function LandmarkGrid({
  countries,
  initialTimestamp,
}: LandmarkGridProps) {
  const [selectedRegion, setSelectedRegion] = useState("All");

  const filteredCountries = useMemo(() => {
    if (selectedRegion === "All") return countries;
    return countries.filter((c) => c.region === selectedRegion);
  }, [countries, selectedRegion]);

  return (
    <section>
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="mb-7 flex flex-col gap-4 border-b border-[var(--border-pill)] pb-4 sm:flex-row sm:items-end sm:justify-between"
      >
        <div>
          <h2 className="text-xs font-medium tracking-[0.24em] uppercase text-[var(--ink)]">
            Curated Horizons
          </h2>
          <p className="mt-1 text-xs text-[var(--ink-subtle)]">
            {filteredCountries.length} Destinations · Live Solar Atmosphere
          </p>
        </div>

        {/* Minimalist Region Filter Pills */}
        <div
          role="tablist"
          aria-label="Filter destinations by region"
          className="flex flex-wrap items-center gap-1.5"
        >
          {REGIONS.map((region, idx) => {
            const active = selectedRegion === region;
            return (
              <motion.button
                key={region}
                type="button"
                role="tab"
                aria-selected={active}
                initial={{ opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{
                  duration: 0.4,
                  delay: 0.08 + idx * 0.04,
                  ease: [0.22, 1, 0.36, 1],
                }}
                onClick={() => setSelectedRegion(region)}
                className={`rounded-full px-3 py-1 text-[10px] font-medium tracking-[0.18em] uppercase transition-all ${
                  active
                    ? "bg-[var(--ink)] text-[var(--canvas)]"
                    : "border border-[var(--border-pill)] bg-[var(--surface-pill)] text-[var(--ink-muted)] hover:bg-[var(--surface-pill-hover)] hover:text-[var(--ink)]"
                }`}
              >
                {region}
              </motion.button>
            );
          })}
        </div>
      </motion.div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {filteredCountries.map((country, idx) => (
          <LandmarkCard
            key={country.slug}
            country={country}
            index={idx}
            initialTimestamp={initialTimestamp}
          />
        ))}
      </div>
    </section>
  );
}
