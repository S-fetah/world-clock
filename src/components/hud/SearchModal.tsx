"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Moon, Search, Sun, Sunset, X } from "lucide-react";
import { ALL_COUNTRIES } from "@/data/all-countries";
import { useClockPreferences } from "@/context/ClockPreferencesContext";
import { getSolarPhase } from "@/lib/solarPhase";
import type { CountryRecord, TimeOfDayPhase } from "@/types/country";
import type { CityResult } from "@/types/place";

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
    return <Sun className="h-3.5 w-3.5 text-amber-500" strokeWidth={1.5} />;
  }
  if (phase === "evening") {
    return <Sunset className="h-3.5 w-3.5 text-orange-500" strokeWidth={1.5} />;
  }
  return <Moon className="h-3.5 w-3.5 text-indigo-400" strokeWidth={1.5} />;
}

interface Result {
  key: string;
  href: string;
  title: string;
  subtitle: string;
  timezone: string;
  lat: number;
  lng: number;
}

const fromCountry = (c: CountryRecord): Result => ({
  key: c.slug,
  href: `/country/${c.slug}`,
  title: c.name,
  subtitle: `${c.capital}, ${c.region}`,
  timezone: c.primaryTimezone,
  ...c.coordinates,
});

const fromCity = (c: CityResult): Result => ({
  key: `city-${c.id}`,
  href: `/city/${c.id}`,
  title: c.name,
  subtitle: c.country,
  timezone: c.timezone,
  lat: c.lat,
  lng: c.lng,
});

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
  const { isSearchOpen, closeSearch, hour12 } = useClockPreferences();
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [now, setNow] = useState(() => new Date());
  const inputRef = useRef<HTMLInputElement>(null);
  const activeRef = useRef<HTMLButtonElement>(null);

  // Keep the keyboard selection visible.
  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: "nearest" });
  }, [activeIndex]);

  useEffect(() => {
    if (!isSearchOpen) return;
    const opener = document.activeElement as HTMLElement | null;

    // Focus now: a delayed reset here used to erase the first keystrokes.
    inputRef.current?.focus();
    const refresh = setTimeout(() => setNow(new Date()), 0);

    const interval = setInterval(() => {
      setNow(new Date());
    }, 15000);

    return () => {
      clearTimeout(refresh);
      clearInterval(interval);
      opener?.focus();
      // Reset on close, so the next open starts empty.
      setQuery("");
      setActiveIndex(0);
    };
  }, [isSearchOpen]);

  // Cities live on the server; keep the last answer on screen while the next one loads.
  const term = query.trim();
  const [cityData, setCityData] = useState<{ term: string; cities: CityResult[] }>({
    term: "",
    cities: [],
  });
  const searching = term.length >= 2 && cityData.term !== term;

  useEffect(() => {
    if (!isSearchOpen || term.length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      fetch(`/api/places?q=${encodeURIComponent(term)}`, { signal: controller.signal })
        .then((res) => (res.ok ? res.json() : { results: [] }))
        .then((data: { results: CityResult[] }) => setCityData({ term, cities: data.results }))
        .catch(() => {
          if (!controller.signal.aborted) setCityData({ term, cities: [] });
        });
    }, 150);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [term, isSearchOpen]);

  const results = useMemo(() => {
    const scored = ALL_COUNTRIES.map((country) => ({
      country,
      score: fuzzyScore(country, term),
    }))
      .filter((item) => item.score > 0)
      .sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        if (a.country.featured !== b.country.featured) {
          return a.country.featured ? -1 : 1;
        }
        return a.country.name.localeCompare(b.country.name);
      });

    if (term.length < 2) return scored.slice(0, 40).map((item) => fromCountry(item.country));

    // Name matches first, then cities. Loose letter matches only when nothing else fits.
    const strong = scored.filter((item) => item.score >= 55).map((item) => fromCountry(item.country));
    const found = [...strong, ...cityData.cities.map(fromCity)];
    if (found.length || searching) return found;
    return scored.slice(0, 8).map((item) => fromCountry(item.country));
  }, [term, cityData, searching]);

  const handleQueryChange = (value: string) => {
    setQuery(value);
    setActiveIndex(0);
  };

  const open = (result: Result) => {
    closeSearch();
    router.push(result.href);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Tab") {
      // Arrows move through results, so Tab only needs to stay inside the dialog.
      e.preventDefault();
      inputRef.current?.focus();
    } else if (e.key === "Escape") {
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
      open(results[activeIndex]);
    }
  };

  return (
    <AnimatePresence>
      {isSearchOpen ? (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Search places"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          onClick={closeSearch}
          onKeyDown={handleKeyDown}
          data-lenis-prevent
          className="fixed inset-0 z-50 flex items-start justify-center bg-[#040816]/70 px-3 pt-4 backdrop-blur-xl sm:pt-24"
        >
          <motion.div
            initial={{ opacity: 0, y: 32, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl overflow-hidden rounded-[2rem] border border-line bg-panel text-ink shadow-[0_40px_120px_rgba(0,0,0,0.5)]"
          >
            <div className="flex items-center gap-3 border-b border-line px-6 py-5">
              <Search className="h-5 w-5 shrink-0 text-muted" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => handleQueryChange(e.target.value)}
                placeholder="Search a city or country"
                aria-label="Search places"
                className="w-full bg-transparent font-display text-xl focus:outline-none placeholder:text-muted sm:text-2xl"
              />
              <button
                type="button"
                onClick={closeSearch}
                aria-label="Close search"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-ink/10 hover:text-ink"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="max-h-[60vh] overflow-y-auto overscroll-contain p-2">
              {results.length === 0 ? (
                <p className="px-4 py-14 text-center text-muted">
                  {searching
                    ? "Searching…"
                    : <>Nothing matches &ldquo;{query}&rdquo;. Try a city, a country, or &ldquo;city, country&rdquo;.</>}
                </p>
              ) : (
                <ul role="listbox" aria-label="Matching places">
                  {results.map((result, idx) => {
                    const phase = getSolarPhase(result.lat, result.lng, result.timezone, now);
                    const isActive = idx === activeIndex;

                    return (
                      <li key={result.key} role="presentation">
                        <button
                          type="button"
                          role="option"
                          ref={isActive ? activeRef : undefined}
                          aria-selected={isActive}
                          onMouseMove={() => setActiveIndex(idx)}
                          onClick={() => open(result)}
                          className={`flex w-full items-center justify-between gap-4 rounded-2xl px-4 py-3 text-left ${isActive ? "bg-ink text-canvas" : ""}`}
                        >
                          <span className="min-w-0">
                            <span className="block truncate font-display text-lg font-semibold">{result.title}</span>
                            <span className="block truncate text-sm opacity-65">{result.subtitle}</span>
                          </span>
                          <span className="flex shrink-0 items-center gap-3">
                            <PhaseIcon phase={phase} />
                            <span className="font-display text-2xl font-light tabular-nums">
                              {formatShortTime(result.timezone, hour12, now)}
                            </span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div className="flex justify-between border-t border-line px-6 py-3 text-sm text-muted">
              <span>{ALL_COUNTRIES.length} countries and their cities</span>
              <span className="hidden sm:inline">Arrows to move, Enter to open, Esc to close</span>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
