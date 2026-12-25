"use client";

import { ViewTransition } from "react";
import Link from "next/link";
import { useClockPreferences } from "@/context/ClockPreferencesContext";
import { useLiveTime } from "@/hooks/useLiveTime";
import { DynamicPhotoBackdrop } from "@/components/background/DynamicPhotoBackdrop";
import { FavoriteButton } from "@/components/hud/FavoriteButton";
import { resolveCuratedPhoto } from "@/lib/imageResolver";
import { describeOffset } from "@/lib/sun";
import type { CountryRecord } from "@/types/country";

interface LandmarkCardProps {
  country: CountryRecord;
  initialTimestamp?: number;
  viewTransitionPrefix?: string;
  className?: string;
  sizes?: string;
}

export function LandmarkCard({
  country,
  initialTimestamp,
  viewTransitionPrefix = "country-photo",
  className = "",
  sizes = "(max-width: 768px) 100vw, 50vw",
}: LandmarkCardProps) {
  const { hour12 } = useClockPreferences();
  const { timeString, dayPeriod, phase, date, mounted } = useLiveTime({
    timezone: country.primaryTimezone,
    lat: country.coordinates.lat,
    lng: country.coordinates.lng,
    hour12,
    initialTimestamp,
  });

  const curated = resolveCuratedPhoto(country, phase);
  const landmark = curated?.variant.locationName.split(",")[0] ?? country.capital;

  return (
    <article
      data-phase={phase}
      className={`group relative isolate overflow-clip rounded-[1.75rem] bg-[#0d1429] text-white ${className}`}
    >
      <ViewTransition name={`${viewTransitionPrefix}-${country.slug}`}>
        <div className="absolute inset-0 overflow-clip">
          <div className="scroll-drift absolute -inset-y-[8%] inset-x-0">
            <DynamicPhotoBackdrop
              country={country}
              phase={phase}
              sizes={sizes}
              imageClassName="transition-transform duration-[1200ms] ease-out-expo group-hover:scale-[1.07]"
            />
          </div>
        </div>
      </ViewTransition>
      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-[#040816]/90 via-transparent to-[#040816]/40" />

      <Link href={`/country/${country.slug}`} className="absolute inset-0 z-10 flex flex-col justify-between p-5 sm:p-7">
        <span className="block pr-12">
          <span className="block font-display text-2xl font-semibold leading-tight sm:text-3xl">{country.name}</span>
          <span className="mt-0.5 block truncate text-sm text-white/75">{landmark}</span>
        </span>
        <span className="flex flex-wrap items-end justify-between gap-x-4">
          <span className="flex items-baseline gap-2 font-display font-extralight leading-none tabular-nums text-[clamp(3.25rem,6vw,6rem)]">
            <span suppressHydrationWarning>{timeString}</span>
            {dayPeriod ? <span suppressHydrationWarning className="text-lg">{dayPeriod}</span> : null}
          </span>
          <span className="flex items-center gap-2 pb-1.5 text-sm text-white/80">
            <span className="h-1.5 w-1.5 rounded-full bg-sun shadow-[0_0_10px_2px_var(--sun)]" />
            {mounted ? describeOffset(country.primaryTimezone, date) : "Local time"}
          </span>
        </span>
      </Link>

      <FavoriteButton slug={country.slug} countryName={country.name} className="absolute right-4 top-4 z-20 sm:right-6 sm:top-6" />
    </article>
  );
}
