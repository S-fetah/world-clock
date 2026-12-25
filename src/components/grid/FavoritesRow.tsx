"use client";

import { motion } from "motion/react";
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
    <motion.section
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      aria-labelledby="saved-title"
      className="mb-28"
    >
      <h2 id="saved-title" className="mb-8 text-4xl font-semibold tracking-[-0.03em] sm:text-5xl">
        Saved locations
      </h2>
      {/* Swipeable rail: native scroll-snap, no carousel library. */}
      <div data-lenis-prevent-touch className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-4">
        {savedCountries.map((country) => (
          <LandmarkCard
            key={country.slug}
            country={country}
            initialTimestamp={initialTimestamp}
            viewTransitionPrefix="fav-photo"
            className="h-[360px] w-[85vw] max-w-[480px] shrink-0 snap-start"
            sizes="(max-width: 640px) 85vw, 480px"
          />
        ))}
      </div>
    </motion.section>
  );
}
