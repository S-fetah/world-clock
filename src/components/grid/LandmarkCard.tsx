"use client";

import { ViewTransition } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { useClockPreferences } from "@/context/ClockPreferencesContext";
import { useLiveTime } from "@/hooks/useLiveTime";
import { DynamicPhotoBackdrop } from "@/components/background/DynamicPhotoBackdrop";
import { FavoriteButton } from "@/components/hud/FavoriteButton";
import { resolveCuratedPhoto } from "@/lib/imageResolver";
import type { CountryRecord } from "@/types/country";

interface LandmarkCardProps {
  country: CountryRecord;
  index?: number;
  initialTimestamp?: number;
  viewTransitionPrefix?: string;
}

export function LandmarkCard({
  country,
  index = 0,
  initialTimestamp,
  viewTransitionPrefix = "country-photo",
}: LandmarkCardProps) {
  const { hour12 } = useClockPreferences();
  const { timeString, dayPeriod, phase } = useLiveTime({
    timezone: country.primaryTimezone,
    lat: country.coordinates.lat,
    lng: country.coordinates.lng,
    hour12,
    initialTimestamp,
  });

  const curated = resolveCuratedPhoto(country, phase);
  const landmarkShort =
    curated?.variant.locationName.split(",")[0] ?? country.capital;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{
        duration: 0.55,
        delay: Math.min((index % 3) * 0.08, 0.24),
        ease: [0.22, 1, 0.36, 1],
      }}
    >
      <Link
        href={`/country/${country.slug}`}
        className="group relative block aspect-[16/10] w-full overflow-hidden rounded-2xl border border-[var(--card-border)] bg-[#0E1016] shadow-[0_12px_32px_rgba(0,0,0,0.16)] transition-shadow duration-500 hover:shadow-[0_20px_48px_rgba(0,0,0,0.28)]"
      >
        <ViewTransition name={`${viewTransitionPrefix}-${country.slug}`}>
          <div className="absolute inset-0">
            <DynamicPhotoBackdrop
              country={country}
              phase={phase}
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
              imageClassName="transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
            />
          </div>
        </ViewTransition>

        {/* Top-left: Country & exact landmark location */}
        <div className="absolute inset-x-4 top-4 z-10 flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-[11px] font-medium tracking-[0.2em] uppercase text-white/90 drop-shadow">
              {country.name} <span className="text-white/45">·</span>{" "}
              <span className="text-white/75">{landmarkShort}</span>
            </p>
          </div>
          <FavoriteButton
            slug={country.slug}
            countryName={country.name}
            variant="icon"
          />
        </div>

        {/* Center: Live ticking time */}
        <div className="relative z-10 flex h-full w-full items-center justify-center px-4">
          <div
            className="flex items-baseline gap-1.5 font-extralight text-5xl tracking-tight text-white tabular-nums drop-shadow-[0_4px_20px_rgba(0,0,0,0.5)] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-0.5 sm:text-6xl"
          >
            <span suppressHydrationWarning>{timeString}</span>
            {dayPeriod ? (
              <span
                suppressHydrationWarning
                className="text-sm font-light tracking-[0.18em] uppercase text-white/75"
              >
                {dayPeriod}
              </span>
            ) : null}
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
