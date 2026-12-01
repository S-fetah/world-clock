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
  Moon,
  Sun,
  Sunset,
  X,
} from "lucide-react";
import { useClockPreferences } from "@/context/ClockPreferencesContext";
import { useLiveTime } from "@/hooks/useLiveTime";
import { DynamicPhotoBackdrop } from "@/components/background/DynamicPhotoBackdrop";
import { LiveClock } from "@/components/clock/LiveClock";
import { FavoriteButton } from "@/components/hud/FavoriteButton";
import type { ResolvedPhoto } from "@/lib/imageResolver";
import type { CountryRecord, TimeOfDayPhase } from "@/types/country";

interface CountryDetailClientProps {
  country: CountryRecord;
  initialPhoto: ResolvedPhoto;
  initialTimestamp: number;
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

  const { timeString, dayPeriod, dateSubtitle, phase: solarPhase } =
    useLiveTime({
      timezone: country.primaryTimezone,
      lat: country.coordinates.lat,
      lng: country.coordinates.lng,
      hour12,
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
          ? `${country.name} saved to Landing`
          : `${country.name} removed from Saved`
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
    <main className="relative flex h-[100dvh] w-full flex-col items-center justify-center overflow-hidden bg-[#08090C]">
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

      {/* Top Controls + In-Country Place Search */}
      <AnimatePresence>
        {!zenMode ? (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-x-0 top-0 z-30 flex flex-wrap items-center justify-between gap-3 px-5 py-5 sm:px-8"
          >
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-xs font-medium tracking-[0.16em] uppercase text-white backdrop-blur-xl shadow-2xl transition-colors hover:bg-white/20"
            >
              <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>Back</span>
            </Link>

            {/* Custom Place Search inside this country */}
            <form
              onSubmit={handlePlaceSubmit}
              className="order-3 flex w-full items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 backdrop-blur-xl shadow-2xl transition-colors focus-within:border-white/30 focus-within:bg-white/15 sm:order-2 sm:w-auto sm:min-w-[300px] md:min-w-[360px]"
            >
              {isPlaceLoading ? (
                <Loader2
                  className="h-3.5 w-3.5 shrink-0 animate-spin text-white/75"
                  strokeWidth={1.5}
                />
              ) : (
                <MapPin
                  className="h-3.5 w-3.5 shrink-0 text-white/70"
                  strokeWidth={1.5}
                />
              )}
              <input
                type="text"
                value={placeInput}
                onChange={(e) => setPlaceInput(e.target.value)}
                aria-label={`Search places in ${country.name}`}
                placeholder={`Explore ${country.name} (${hintExamples})...`}
                className="w-full bg-transparent text-xs text-white placeholder:text-white/50 focus:outline-none"
              />
              {activePlace || placeInput ? (
                <button
                  type="button"
                  onClick={handleClearPlace}
                  aria-label="Reset to iconic landmark"
                  title="Reset to iconic landmark"
                  className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-white/65 transition-colors hover:bg-white/15 hover:text-white"
                >
                  <X className="h-3 w-3" strokeWidth={1.5} />
                </button>
              ) : null}
            </form>

            <div className="order-2 flex items-center gap-2.5 sm:order-3">
              <button
                type="button"
                onClick={toggleHour12}
                aria-label="Toggle 12-hour or 24-hour format"
                className="rounded-full border border-white/15 bg-white/10 px-3 py-2 text-[11px] font-medium tracking-[0.16em] uppercase text-white/85 backdrop-blur-xl shadow-2xl transition-colors hover:bg-white/20"
              >
                {hour12 ? "12H" : "24H"}
              </button>
              <FavoriteButton
                slug={country.slug}
                countryName={country.name}
                variant="pill"
                onToggle={handleFavoriteToggle}
              />
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Centerpiece Clock & Country Metadata (Vertical-Only Choreography) */}
      <div className="relative z-10 flex flex-col items-center px-6 text-center">
        <motion.div
          key={`clock-${country.slug}`}
          initial={{ opacity: 0, y: -24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
        >
          <LiveClock
            timeString={timeString}
            dayPeriod={dayPeriod}
            className="text-[clamp(5rem,16vw,14rem)] leading-none"
            periodClassName="text-[clamp(1.1rem,2.6vw,2.25rem)]"
          />
        </motion.div>

        <motion.h1
          key={`title-${country.slug}`}
          initial={{ opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.22, ease: [0.22, 1, 0.36, 1] }}
          className="mt-4 text-lg font-light tracking-[0.34em] uppercase text-white/95 sm:text-2xl"
        >
          {country.name}
        </motion.h1>

        <AnimatePresence mode="wait">
          <motion.p
            key={activePhoto.variant.locationName}
            initial={{ opacity: 0, y: -14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 14 }}
            transition={{ duration: 0.55, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            className="mt-2.5 flex flex-wrap items-center justify-center gap-x-2 text-[11px] font-normal tracking-[0.22em] uppercase text-white/75 sm:text-xs"
          >
            <span>{activePhoto.variant.locationName}</span>
            <span className="text-white/40">·</span>
            <span suppressHydrationWarning>{dateSubtitle}</span>
          </motion.p>
        </AnimatePresence>
      </div>

      {/* Toast Notification */}
      <AnimatePresence>
        {toastMessage ? (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            className="fixed bottom-20 z-40 rounded-full border border-white/15 bg-black/60 px-4 py-2 text-xs tracking-[0.14em] uppercase text-white backdrop-blur-xl"
          >
            {toastMessage}
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Bottom Controls: Attribution (left) & Phase/Zen controls (right) */}
      <div className="fixed inset-x-0 bottom-0 z-30 flex items-end justify-between gap-4 px-5 py-5 sm:px-8">
        <div className="min-w-0">
          {!zenMode && activePhoto.variant.photographer ? (
            <p className="truncate text-[11px] tracking-wider text-white/45 transition-opacity hover:text-white/80">
              Photo by{" "}
              {activePhoto.variant.photographerUrl ? (
                <a
                  href={activePhoto.variant.photographerUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline decoration-white/25 underline-offset-4 hover:decoration-white/70"
                >
                  {activePhoto.variant.photographer}
                </a>
              ) : (
                activePhoto.variant.photographer
              )}
            </p>
          ) : null}
        </div>

        <div className="flex items-center gap-2">
          {!zenMode ? (
            <div className="hidden items-center rounded-full border border-white/15 bg-white/10 p-1 backdrop-blur-xl shadow-2xl sm:flex">
              {PHASE_OPTIONS.map((opt) => {
                const isSelected = phaseOverride === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setPhaseOverride(opt.value)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-medium tracking-[0.16em] uppercase transition-colors ${
                      isSelected
                        ? "bg-white/20 text-white"
                        : "text-white/60 hover:text-white"
                    }`}
                  >
                    {opt.value === "day" && (
                      <Sun className="h-3 w-3" strokeWidth={1.5} />
                    )}
                    {opt.value === "evening" && (
                      <Sunset className="h-3 w-3" strokeWidth={1.5} />
                    )}
                    {opt.value === "night" && (
                      <Moon className="h-3 w-3" strokeWidth={1.5} />
                    )}
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          ) : null}

          <button
            type="button"
            onClick={() => setZenMode((prev) => !prev)}
            title={zenMode ? "Exit Zen Mode" : "Enter Zen Mode"}
            aria-label={zenMode ? "Exit Zen Mode" : "Enter Zen Mode"}
            className={`inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white/80 backdrop-blur-xl shadow-2xl transition-all hover:bg-white/20 hover:text-white ${
              zenMode ? "opacity-25 hover:opacity-100" : "opacity-100"
            }`}
          >
            {zenMode ? (
              <Eye className="h-4 w-4" strokeWidth={1.5} />
            ) : (
              <EyeOff className="h-4 w-4" strokeWidth={1.5} />
            )}
          </button>
        </div>
      </div>
    </main>
  );
}
