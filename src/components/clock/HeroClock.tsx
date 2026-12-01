"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { ChevronDown, Moon, Sun, Sunset } from "lucide-react";
import { useClockPreferences } from "@/context/ClockPreferencesContext";
import { useLiveTime } from "@/hooks/useLiveTime";
import { LiveClock } from "./LiveClock";
import { DynamicPhotoBackdrop } from "@/components/background/DynamicPhotoBackdrop";
import type { ResolvedPhoto } from "@/lib/imageResolver";
import type { CountryRecord, TimeOfDayPhase } from "@/types/country";

interface HeroClockProps {
  initialCountry: CountryRecord;
  initialPhoto: ResolvedPhoto;
  initialTimestamp: number;
}

const PHASE_LABEL: Record<TimeOfDayPhase, string> = {
  day: "Daylight",
  evening: "Golden Hour",
  night: "Night",
};

export function HeroClock({
  initialCountry,
  initialPhoto,
  initialTimestamp,
}: HeroClockProps) {
  const { hour12, heroCountryOverride } = useClockPreferences();
  const activeCountry = heroCountryOverride ?? initialCountry;

  const { timeString, dayPeriod, dateSubtitle, phase } = useLiveTime({
    timezone: activeCountry.primaryTimezone,
    lat: activeCountry.coordinates.lat,
    lng: activeCountry.coordinates.lng,
    hour12,
    initialTimestamp,
  });

  const [locationLabel, setLocationLabel] = useState(
    initialPhoto.variant.locationName
  );

  const handlePhotoResolved = useCallback((photo: ResolvedPhoto) => {
    setLocationLabel(photo.variant.locationName);
  }, []);

  const scrollToExplore = () => {
    const el = document.getElementById("explore-grid");
    el?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section className="relative flex h-[100dvh] w-full flex-col items-center justify-center overflow-hidden">
      <DynamicPhotoBackdrop
        country={activeCountry}
        phase={phase}
        initialPhoto={
          activeCountry.iso2 === initialCountry.iso2 ? initialPhoto : undefined
        }
        priority
        kenBurns
        animateReveal
        sizes="100vw"
        onPhotoResolved={handlePhotoResolved}
      />

      {/* Centerpiece Editorial Typography */}
      <div className="relative z-10 flex flex-col items-center px-6 text-center">
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/25 px-3.5 py-1 text-[10px] font-medium tracking-[0.24em] uppercase text-white/85 backdrop-blur-md"
        >
          {phase === "day" && (
            <Sun className="h-3 w-3 text-amber-300" strokeWidth={1.5} />
          )}
          {phase === "evening" && (
            <Sunset className="h-3 w-3 text-orange-300" strokeWidth={1.5} />
          )}
          {phase === "night" && (
            <Moon className="h-3 w-3 text-indigo-300" strokeWidth={1.5} />
          )}
          <span suppressHydrationWarning>{PHASE_LABEL[phase]}</span>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
        >
          <LiveClock
            timeString={timeString}
            dayPeriod={dayPeriod}
            className="text-[clamp(4.5rem,14vw,12rem)] leading-none"
            periodClassName="text-[clamp(1rem,2.4vw,2rem)]"
          />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, delay: 0.44, ease: [0.22, 1, 0.36, 1] }}
        >
          <Link
            href={`/country/${activeCountry.slug}`}
            className="mt-5 inline-flex flex-wrap items-center justify-center gap-x-2 text-[11px] font-normal tracking-[0.22em] uppercase text-white/85 transition-colors hover:text-white sm:text-xs"
          >
            <span>
              {locationLabel}, {activeCountry.name}
            </span>
            <span className="text-white/45">·</span>
            <span suppressHydrationWarning>{dateSubtitle}</span>
          </Link>
        </motion.div>
      </div>

      {/* Subtle Bottom Fade into Page Canvas */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[var(--canvas)]/70 to-transparent"
      />

      {/* Subtle Scroll Indicator */}
      <motion.button
        type="button"
        onClick={scrollToExplore}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6, duration: 0.8 }}
        aria-label="Scroll to explore world clocks"
        className="absolute bottom-7 z-10 flex flex-col items-center gap-2 text-[10px] tracking-[0.26em] uppercase text-white/70 transition-colors hover:text-white"
      >
        <span>Explore</span>
        <motion.span
          animate={{ y: [0, 5, 0] }}
          transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
        >
          <ChevronDown className="h-4 w-4" strokeWidth={1.5} />
        </motion.span>
      </motion.button>
    </section>
  );
}
