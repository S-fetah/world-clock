"use client";

import { AnimatePresence, motion } from "motion/react";
import { getCountryBySlug } from "@/data/all-countries";
import { useFavorites } from "@/hooks/useFavorites";
import { LandmarkCard } from "./LandmarkCard";
import type { CountryRecord } from "@/types/country";

interface FavoritesRowProps {
  initialTimestamp?: number;
}

export function FavoritesRow({ initialTimestamp }: FavoritesRowProps) {
  const { favorites, hydrated } = useFavorites();

  if (!hydrated || favorites.length === 0) {
    return null;
  }

  const savedCountries = favorites
    .map((slug) => getCountryBySlug(slug))
    .filter((c): c is CountryRecord => Boolean(c));

  if (savedCountries.length === 0) {
    return null;
  }

  return (
    <AnimatePresence>
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="mb-16"
      >
        <div className="mb-6 flex items-baseline justify-between border-b border-[var(--border-pill)] pb-3">
          <h2 className="text-xs font-medium tracking-[0.24em] uppercase text-[var(--ink)]">
            Saved Locations
          </h2>
          <span className="text-[11px] tracking-[0.18em] uppercase text-[var(--ink-subtle)]">
            {savedCountries.length}{" "}
            {savedCountries.length === 1 ? "Place" : "Places"}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {savedCountries.map((country, idx) => (
            <LandmarkCard
              key={country.slug}
              country={country}
              index={idx}
              initialTimestamp={initialTimestamp}
              viewTransitionPrefix="fav-photo"
            />
          ))}
        </div>
      </motion.section>
    </AnimatePresence>
  );
}
