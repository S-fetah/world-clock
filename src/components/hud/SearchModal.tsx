"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Moon, Search, Sun, Sunset, X } from "lucide-react";
import { ALL_COUNTRIES } from "@/data/all-countries";
import { useClockPreferences } from "@/context/ClockPreferencesContext";
import { getSolarPhase } from "@/lib/solarPhase";
import type { CountryRecord, TimeOfDayPhase } from "@/types/country";

function formatShortTime(timezone: string, hour12: boolean, now: Date): string {
  try {
    return new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      hour: "2-digit",
      minute: "2-digit",
      hour12,
    }).format(now);
  } catch {
    return "--:--";
  }
}

function PhaseIcon({ phase }: { phase: TimeOfDayPhase }) {
  if (phase === "day") {
    return <Sun className="h-3.5 w-3.5 text-amber-300" strokeWidth={1.5} />;
  }
  if (phase === "evening") {
    return <Sunset className="h-3.5 w-3.5 text-orange-400" strokeWidth={1.5} />;
  }
  return <Moon className="h-3.5 w-3.5 text-indigo-300" strokeWidth={1.5} />;
}

function fuzzyScore(country: CountryRecord, query: string): number {
  const q = query.trim().toLowerCase();
  if (!q) return country.featured ? 2 : 1;

  const name = country.name.toLowerCase();
  const capital = country.capital.toLowerCase();
  const iso2 = country.iso2.toLowerCase();
  const region = country.region.toLowerCase();

  if (iso2 === q || name === q || capital === q) return 100;
  if (name.startsWith(q)) return 80;
  if (capital.startsWith(q)) return 70;
  if (name.includes(q)) return 55;
  if (capital.includes(q)) return 45;
  if (region.includes(q)) return 25;

  // Subsequence fuzzy check on name + capital
  const haystack = `${name} ${capital}`;
  let qi = 0;
  for (let i = 0; i < haystack.length && qi < q.length; i++) {
    if (haystack[i] === q[qi]) qi++;
  }
  return qi === q.length ? 15 : 0;
}

export function SearchModal() {
  const router = useRouter();
  const { isSearchOpen, closeSearch, hour12, theme } = useClockPreferences();
  const isLight = theme === "light";
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [now, setNow] = useState(() => new Date());
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isSearchOpen) return;

    const focusTimer = setTimeout(() => {
      setNow(new Date());
      setQuery("");
      setActiveIndex(0);
      inputRef.current?.focus();
    }, 30);

    const interval = setInterval(() => {
      setNow(new Date());
    }, 15000);

    return () => {
      clearTimeout(focusTimer);
      clearInterval(interval);
    };
  }, [isSearchOpen]);

  const results = useMemo(() => {
    const scored = ALL_COUNTRIES.map((country) => ({
      country,
      score: fuzzyScore(country, query),
    }))
      .filter((item) => item.score > 0)
      .sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        if (a.country.featured !== b.country.featured) {
          return a.country.featured ? -1 : 1;
        }
        return a.country.name.localeCompare(b.country.name);
      });

    return scored.slice(0, 40).map((item) => item.country);
  }, [query]);

  const handleQueryChange = (value: string) => {
    setQuery(value);
    setActiveIndex(0);
  };

  const navigateToCountry = (country: CountryRecord) => {
    closeSearch();
    router.push(`/country/${country.slug}`);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      closeSearch();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (results.length > 0 ? (prev + 1) % results.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) =>
        results.length > 0 ? (prev - 1 + results.length) % results.length : 0
      );
    } else if (e.key === "Enter" && results[activeIndex]) {
      e.preventDefault();
      navigateToCountry(results[activeIndex]);
    }
  };

  return (
    <AnimatePresence>
      {isSearchOpen ? (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Search countries"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          onClick={closeSearch}
          onKeyDown={handleKeyDown}
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 px-4 pt-16 backdrop-blur-2xl sm:pt-24"
        >
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-2xl overflow-hidden rounded-3xl border shadow-2xl ${
              isLight
                ? "border-black/10 bg-[#FAF9F6]/95 text-[#111318]"
                : "border-white/15 bg-[#0C0E14]/90 text-white"
            }`}
          >
            {/* Search input header */}
            <div
              className={`flex items-center gap-3 border-b px-5 py-4 ${
                isLight ? "border-black/10" : "border-white/10"
              }`}
            >
              <Search
                className={`h-4 w-4 shrink-0 ${
                  isLight ? "text-black/50" : "text-white/60"
                }`}
                strokeWidth={1.5}
              />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => handleQueryChange(e.target.value)}
                placeholder="Search any country, capital, ISO code, or region..."
                className={`w-full bg-transparent text-sm focus:outline-none sm:text-base ${
                  isLight
                    ? "text-[#111318] placeholder:text-black/40"
                    : "text-white placeholder:text-white/40"
                }`}
              />
              <button
                type="button"
                onClick={closeSearch}
                aria-label="Close search"
                className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors ${
                  isLight
                    ? "text-black/55 hover:bg-black/5 hover:text-black"
                    : "text-white/60 hover:bg-white/10 hover:text-white"
                }`}
              >
                <X className="h-4 w-4" strokeWidth={1.5} />
              </button>
            </div>

            {/* Results list */}
            <div className="max-h-[60vh] overflow-y-auto p-2">
              {results.length === 0 ? (
                <div className="px-4 py-12 text-center text-sm text-white/50">
                  No destinations match &ldquo;{query}&rdquo;.
                </div>
              ) : (
                <ul role="listbox" className="space-y-1">
                  {results.map((country, idx) => {
                    const phase = getSolarPhase(
                      country.coordinates.lat,
                      country.coordinates.lng,
                      country.primaryTimezone,
                      now
                    );
                    const timeStr = formatShortTime(
                      country.primaryTimezone,
                      hour12,
                      now
                    );
                    const isActive = idx === activeIndex;

                    return (
                      <li key={country.slug}>
                        <button
                          type="button"
                          role="option"
                          aria-selected={isActive}
                          onMouseEnter={() => setActiveIndex(idx)}
                          onClick={() => navigateToCountry(country)}
                          className={`flex w-full items-center justify-between rounded-2xl px-4 py-3 text-left transition-colors ${
                            isActive
                              ? isLight
                                ? "bg-black/8 text-[#111318]"
                                : "bg-white/12 text-white"
                              : isLight
                                ? "text-[#111318]/80 hover:bg-black/5"
                                : "text-white/80 hover:bg-white/8"
                          }`}
                        >
                          <div className="min-w-0 pr-4">
                            <div className="flex items-center gap-2.5">
                              <span className="truncate text-sm font-medium">
                                {country.name}
                              </span>
                              <span
                                className={`rounded border px-1.5 py-0.5 font-mono text-[10px] tracking-wider ${
                                  isLight
                                    ? "border-black/15 text-black/55"
                                    : "border-white/15 text-white/55"
                                }`}
                              >
                                {country.iso2}
                              </span>
                            </div>
                            <p
                              className={`mt-0.5 truncate text-xs tracking-wide ${
                                isLight ? "text-black/50" : "text-white/50"
                              }`}
                            >
                              {country.capital} · {country.region}
                            </p>
                          </div>

                          <div className="flex shrink-0 items-center gap-3">
                            <PhaseIcon phase={phase} />
                            <span className="font-light text-base tracking-tight tabular-nums">
                              {timeStr}
                            </span>
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {/* Footer hints */}
            <div
              className={`flex items-center justify-between border-t px-5 py-2.5 text-[11px] tracking-wider ${
                isLight
                  ? "border-black/10 text-black/45"
                  : "border-white/10 text-white/40"
              }`}
            >
              <span>{ALL_COUNTRIES.length} DESTINATIONS INDEXED</span>
              <span className="hidden sm:inline">↑↓ NAVIGATE · ↵ OPEN · ESC CLOSE</span>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
