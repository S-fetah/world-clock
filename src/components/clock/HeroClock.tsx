"use client";

import { useCallback, useRef, useState } from "react";
import Link from "next/link";
import { motion, useScroll, useTransform } from "motion/react";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { useCalmMotion } from "@/hooks/useCalmMotion";
import { useClockPreferences } from "@/context/ClockPreferencesContext";
import { useLiveTime } from "@/hooks/useLiveTime";
import { LiveClock } from "./LiveClock";
import { SunArc } from "./SunArc";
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
  evening: "Golden hour",
  night: "Night",
};

const delay = (seconds: number) => ({ animationDelay: `${seconds}s` });

export function HeroClock({ initialCountry, initialPhoto, initialTimestamp }: HeroClockProps) {
  const { hour12, heroCountryOverride } = useClockPreferences();
  const country = heroCountryOverride ?? initialCountry;

  const { timeString, dayPeriod, dateSubtitle, phase, date } = useLiveTime({
    timezone: country.primaryTimezone,
    lat: country.coordinates.lat,
    lng: country.coordinates.lng,
    hour12,
    includeSeconds: true,
    initialTimestamp,
  });

  const [locationLabel, setLocationLabel] = useState(initialPhoto.variant.locationName);
  const handlePhotoResolved = useCallback((photo: ResolvedPhoto) => {
    setLocationLabel(photo.variant.locationName);
  }, []);

  // Photo sinks slower than the page while the type lifts away.
  const ref = useRef<HTMLElement>(null);
  const reduced = useCalmMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const photoY = useTransform(scrollYProgress, [0, 1], ["0%", reduced ? "0%" : "28%"]);
  const typeY = useTransform(scrollYProgress, [0, 1], ["0%", reduced ? "0%" : "-22%"]);
  const fade = useTransform(scrollYProgress, [0, 0.75], [1, reduced ? 1 : 0]);

  return (
    <section ref={ref} data-phase={phase} className="relative flex h-[100svh] min-h-[22rem] w-full flex-col justify-end overflow-hidden text-white">
      <motion.div style={{ y: photoY }} className="absolute inset-0">
        <div className="animate-reveal absolute inset-0">
        <DynamicPhotoBackdrop
          country={country}
          phase={phase}
          initialPhoto={country.iso2 === initialCountry.iso2 ? initialPhoto : undefined}
          priority
          kenBurns
          animateReveal
          sizes="100vw"
          onPhotoResolved={handlePhotoResolved}
        />
        </div>
      </motion.div>
      <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(to_top,rgb(4_8_22/0.88)_0%,rgb(4_8_22/0.4)_38%,transparent_65%,rgb(4_8_22/0.45)_100%)]" />

      <motion.div style={{ y: typeY, opacity: fade }} className="relative z-10 px-5 pb-6 sm:px-10 sm:pb-8">
        <div className="flex items-end justify-between gap-x-12">
          <div className="min-w-0">
            <div className="overflow-hidden pb-1">
              <p style={delay(0.35)} className="animate-rise flex items-center gap-3 text-base sm:text-lg">
                <span className="h-2 w-2 shrink-0 rounded-full bg-sun shadow-[0_0_16px_4px_var(--sun)]" />
                <span suppressHydrationWarning>
                  {PHASE_LABEL[phase]} in {country.capital}, {dateSubtitle}
                </span>
              </p>
            </div>
            <div className="overflow-hidden">
              <div className="animate-rise" style={delay(0.45)}>
                <LiveClock
                  timeString={timeString}
                  dayPeriod={dayPeriod}
                  className="text-[clamp(5.5rem,23vw,21rem)] [@media(max-height:500px)]:text-[30svh] drop-shadow-[0_8px_40px_rgba(0,0,0,0.35)]"
                />
              </div>
            </div>
          </div>

          <div className="mb-3 hidden md:block">
            <SunArc
              lat={country.coordinates.lat}
              lng={country.coordinates.lng}
              timezone={country.primaryTimezone}
              date={date}
              hour12={hour12}
            />
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between gap-4 border-t border-white/25 pt-5">
          <Link href={`/country/${country.slug}`} className="group inline-flex min-w-0 items-center gap-3">
            <span className="line-clamp-2 font-display text-lg font-medium leading-tight sm:text-3xl">
              {locationLabel}, {country.name}
            </span>
            <ArrowUpRight className="h-6 w-6 shrink-0 transition-transform duration-500 ease-out-expo group-hover:translate-x-1 group-hover:-translate-y-1" strokeWidth={1.5} />
          </Link>
          <a href="#planet" aria-label="Scroll to explore world clocks" className="glass flex h-12 w-12 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-white/25">
            <ArrowDown className="h-5 w-5" strokeWidth={1.5} />
          </a>
        </div>
      </motion.div>
    </section>
  );
}
