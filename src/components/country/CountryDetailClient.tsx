"use client";

import { ViewTransition, useCallback, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Loader2,
  MapPin,
  X,
} from "lucide-react";
import { useClockPreferences } from "@/context/ClockPreferencesContext";
import { useLiveTime } from "@/hooks/useLiveTime";
import { DynamicPhotoBackdrop } from "@/components/background/DynamicPhotoBackdrop";
import { LiveClock } from "@/components/clock/LiveClock";
import { SunArc } from "@/components/clock/SunArc";
import { describeOffset } from "@/lib/sun";
import { FavoriteButton } from "@/components/hud/FavoriteButton";
import type { ResolvedPhoto } from "@/lib/imageResolver";
import type { CountryRecord, TimeOfDayPhase } from "@/types/country";

interface CountryDetailClientProps {
  country: CountryRecord;
  initialPhoto: ResolvedPhoto;
  initialTimestamp: number;
  /** Set on city pages: becomes the title, and saving is country-only. */
  city?: string;
}

const PHASE_OPTIONS: Array<{
  value: TimeOfDayPhase | "auto";
  label: string;
}> = [
  { value: "auto", label: "Auto" },
  { value: "day", label: "Day" },
  { value: "evening", label: "Evening" },
  { value: "night", label: "Night" },
];

const EASE = [0.16, 1, 0.3, 1] as const;

const PLACE_HINTS: Record<string, string> = {
  JP: "Tokyo, Asakusa, Hokkaido",
  FR: "Montmartre, Nice, Lyon",
  DZ: "Constantine, Oran, Tamanrasset",
  US: "Grand Canyon, San Francisco, Chicago",
  IT: "Venice, Amalfi Coast, Dolomites",
  CH: "Lauterbrunnen, Lucerne, Zurich",
  ES: "Seville, Madrid, Alhambra",
  GB: "Edinburgh, Oxford, Lake District",
};

export function CountryDetailClient({
  country,
  initialPhoto,
  initialTimestamp,
  city,
}: CountryDetailClientProps) {
  const { hour12, toggleHour12 } = useClockPreferences();
  const [phaseOverride, setPhaseOverride] = useState<TimeOfDayPhase | "auto">(
    "auto"
  );
  const [zenMode, setZenMode] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [activePhoto, setActivePhoto] = useState<ResolvedPhoto>(initialPhoto);

  // Custom in-country place search state
  const [placeInput, setPlaceInput] = useState("");
  const [activePlace, setActivePlace] = useState<string | undefined>(undefined);
  const [isPlaceLoading, setIsPlaceLoading] = useState(false);

  const { timeString, dayPeriod, dateSubtitle, phase: solarPhase, date, mounted } =
    useLiveTime({
      timezone: country.primaryTimezone,
      lat: country.coordinates.lat,
      lng: country.coordinates.lng,
      hour12,
      includeSeconds: true,
      initialTimestamp,
    });

  const effectivePhase: TimeOfDayPhase =
    phaseOverride === "auto" ? solarPhase : phaseOverride;

  const handlePhotoResolved = useCallback((photo: ResolvedPhoto) => {
    setActivePhoto(photo);
  }, []);

  const handlePlaceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = placeInput.trim();
    if (!trimmed) {
      setActivePlace(undefined);
      return;
    }
    setActivePlace(trimmed);
  };

  const handleClearPlace = () => {
    setPlaceInput("");
    setActivePlace(undefined);
  };

  const handleFavoriteToggle = useCallback(
    (saved: boolean) => {
      setToastMessage(
        saved
          ? `${country.name} saved`
          : `${country.name} removed`
      );
      setTimeout(() => {
        setToastMessage((prev) =>
          prev?.startsWith(country.name) ? null : prev
        );
      }, 2400);
    },
    [country.name]
  );

  const hintExamples = PLACE_HINTS[country.iso2] ?? `${country.capital}, landmarks`;

  return (
    <main data-phase={effectivePhase} className="relative flex min-h-[100svh] w-full flex-col justify-between overflow-hidden bg-[#060a17] text-white">
      <ViewTransition name={`country-photo-${country.slug}`}>
        <div className="absolute inset-0">
          <DynamicPhotoBackdrop
            country={country}
            phase={effectivePhase}
            place={activePlace}
            initialPhoto={
              !activePlace && effectivePhase === initialPhoto.actualPhase
                ? initialPhoto
                : undefined
            }
            priority
            kenBurns
            animateReveal
            sizes="100vw"
            onPhotoResolved={handlePhotoResolved}
            onLoadingChange={setIsPlaceLoading}
          />
        </div>
      </ViewTransition>
      <motion.div
        aria-hidden="true"
        animate={{ opacity: zenMode ? 0.25 : 1 }}
        className="absolute inset-0 bg-[linear-gradient(to_top,rgb(4_8_22/0.9)_0%,rgb(4_8_22/0.35)_45%,transparent_70%,rgb(4_8_22/0.5)_100%)]"
      />

      {/* Top: back, place search, preferences */}
      <div className="relative z-30 min-h-[4.5rem]">
        <AnimatePresence>
          {!zenMode ? (
            <motion.div
              initial={{ opacity: 0, y: -24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -24 }}
              transition={{ duration: 0.5, ease: EASE }}
              className="flex flex-wrap items-center justify-between gap-3 px-3 py-3 sm:px-10 sm:py-5"
            >
              <Link href="/" className="glass inline-flex h-11 items-center gap-2 rounded-full px-5 text-sm font-medium transition-colors hover:bg-white/25">
                <ArrowLeft className="h-4 w-4" />
                Back
              </Link>

              <form
                onSubmit={handlePlaceSubmit}
                className="glass order-3 flex h-11 w-full items-center gap-2.5 rounded-full px-4 transition-colors focus-within:border-white/50 md:order-2 md:w-[26rem]"
              >
                {isPlaceLoading ? (
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
                ) : (
                  <MapPin className="h-4 w-4 shrink-0" />
                )}
                <input
                  type="text"
                  value={placeInput}
                  onChange={(e) => setPlaceInput(e.target.value)}
                  aria-label={`Search places in ${country.name}`}
                  placeholder={`Try ${hintExamples}`}
                  className="w-full bg-transparent text-sm placeholder:text-white/60 focus:outline-none"
                />
                {activePlace || placeInput ? (
                  <button
                    type="button"
                    onClick={handleClearPlace}
                    aria-label="Reset to iconic landmark"
                    title="Reset to iconic landmark"
                    className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full hover:bg-white/20"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                ) : null}
              </form>

              <div className="order-2 flex items-center gap-2 md:order-3">
                <button
                  type="button"
                  onClick={toggleHour12}
                  aria-label="Toggle 12-hour or 24-hour format"
                  className="glass h-11 w-12 rounded-full text-sm font-semibold transition-colors hover:bg-white/25"
                >
                  {hour12 ? "12H" : "24H"}
                </button>
                {city ? null : (
                  <FavoriteButton
                    slug={country.slug}
                    countryName={country.name}
                    variant="pill"
                    onToggle={handleFavoriteToggle}
                    className="h-11"
                  />
                )}
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>

      {/* Bottom: clock, place, sun, phase preview */}
      <div className="relative z-20 px-4 pb-5 min-[360px]:px-5 sm:px-10 sm:pb-8">
        <div className="flex items-end justify-between gap-x-12">
          <div className="min-w-0">
            <div className="overflow-hidden pb-1">
              <h1 className="animate-rise text-[clamp(2.5rem,7vw,6.5rem)] [@media(max-height:500px)]:text-4xl font-semibold leading-none tracking-[-0.035em]">
                {city ?? country.name}
              </h1>
            </div>
            <AnimatePresence mode="wait" initial={false}>
              <motion.p
                key={activePhoto.variant.locationName}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.4, ease: EASE }}
                className="mt-1 text-lg text-white/85"
              >
                {activePhoto.variant.locationName}
              </motion.p>
            </AnimatePresence>
            <div className="animate-rise" style={{ animationDelay: "0.1s" }}>
              <LiveClock
                timeString={timeString}
                dayPeriod={dayPeriod}
                className="text-[clamp(5.5rem,22vw,19rem)] [@media(max-height:500px)]:text-[30svh]"
              />
            </div>
          </div>

          {!zenMode ? (
            <div className="mb-3 hidden md:block">
              <SunArc
                lat={country.coordinates.lat}
                lng={country.coordinates.lng}
                timezone={country.primaryTimezone}
                date={date}
                hour12={hour12}
              />
            </div>
          ) : null}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/25 pt-4">
          <p className="text-sm text-white/80">
            <span suppressHydrationWarning>{dateSubtitle}</span>
            {mounted ? <span>, {describeOffset(country.primaryTimezone, date).toLowerCase()}</span> : null}
          </p>

          <div className="flex w-full items-center justify-between gap-2 sm:w-auto">
            {!zenMode ? (
              <div role="group" aria-label="Preview the light" className="glass flex items-center rounded-full p-1">
                {PHASE_OPTIONS.map((opt) => {
                  const isSelected = phaseOverride === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => setPhaseOverride(opt.value)}
                      className={`relative rounded-full px-2.5 py-1.5 text-sm min-[360px]:px-3.5 font-medium transition-colors ${isSelected ? "text-[#060a17]" : "text-white/80 hover:text-white"}`}
                    >
                      {isSelected ? (
                        <motion.span layoutId="phase-pill" className="absolute inset-0 rounded-full bg-white" transition={{ type: "spring", stiffness: 380, damping: 34 }} />
                      ) : null}
                      <span className="relative">{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <span />
            )}

            <button
              type="button"
              onClick={() => setZenMode((prev) => !prev)}
              title={zenMode ? "Exit Zen Mode" : "Enter Zen Mode"}
              aria-label={zenMode ? "Exit Zen Mode" : "Enter Zen Mode"}
              className="glass inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-white/25"
            >
              {zenMode ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {!zenMode && activePhoto.variant.photographer ? (
          <p className="mt-3 truncate text-xs text-white/55">
            Photo by{" "}
            {activePhoto.variant.photographerUrl ? (
              <a
                href={activePhoto.variant.photographerUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-4 hover:text-white"
              >
                {activePhoto.variant.photographer}
              </a>
            ) : (
              activePhoto.variant.photographer
            )}
          </p>
        ) : null}
      </div>

      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 top-20 z-40 flex justify-center">
        <AnimatePresence>
          {toastMessage ? (
            <motion.p
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              className="glass rounded-full px-5 py-2.5 text-sm"
            >
              {toastMessage}
            </motion.p>
          ) : null}
        </AnimatePresence>
      </div>
    </main>
  );
}
