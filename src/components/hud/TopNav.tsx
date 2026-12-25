"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, useMotionValueEvent, useScroll } from "motion/react";
import { Loader2, LocateFixed, Moon, Search, Sun } from "lucide-react";
import { useClockPreferences } from "@/context/ClockPreferencesContext";
import { useUserLocation } from "@/hooks/useUserLocation";

export function TopNav() {
  const { hour12, toggleHour12, theme, toggleTheme, openSearch, setHeroCountryOverride } =
    useClockPreferences();
  const { locating, error, requestPreciseLocation } = useUserLocation((country) => {
    setHeroCountryOverride(country);
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  // Hide while reading downward, return on any upward scroll.
  const [hidden, setHidden] = useState(false);
  const [onCanvas, setOnCanvas] = useState(false);
  const { scrollY } = useScroll();
  useMotionValueEvent(scrollY, "change", (y) => {
    setOnCanvas(y > window.innerHeight * 0.85);
    const delta = y - (scrollY.getPrevious() ?? 0);
    if (Math.abs(delta) > 4) setHidden(delta > 0 && y > 200);
  });

  const control = "glass inline-flex h-11 items-center justify-center rounded-full transition-colors hover:bg-white/25";

  return (
    <motion.header
      initial={{ y: "-100%" }}
      animate={{ y: hidden ? "-100%" : "0%" }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      onFocusCapture={() => setHidden(false)}
      style={{ viewTransitionName: "top-nav" }}
      className={`${onCanvas ? "on-canvas " : ""}fixed inset-x-0 top-0 z-40 flex items-center justify-between gap-2 px-3 py-3 sm:gap-3 sm:px-10 sm:py-5`}
    >
      <Link href="/" className={`${control} px-4 font-display text-lg font-bold tracking-tight sm:px-5`}>
        Horizon
      </Link>

      <button
        type="button"
        onClick={openSearch}
        aria-label="Search 195 countries or cities"
        className={`${control} min-w-0 gap-3 px-3 text-sm sm:max-w-sm sm:flex-1 sm:justify-between sm:px-5`}
      >
        <span className="flex min-w-0 items-center gap-2.5">
          <Search className="h-4 w-4 shrink-0" strokeWidth={1.75} />
          <span className="hidden truncate sm:inline">Search a city or country</span>
        </span>
        <kbd className="hidden rounded-full bg-white/15 px-2 py-0.5 font-sans text-xs sm:inline">Ctrl K</kbd>
      </button>

      <div className="flex items-center gap-1.5 sm:gap-2">
        <button type="button" onClick={toggleHour12} aria-label="Toggle 12-hour or 24-hour clock format" className={`${control} w-12 text-sm font-semibold`}>
          {hour12 ? "12H" : "24H"}
        </button>
        <button
          type="button"
          onClick={toggleTheme}
          title={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
          aria-label={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
          className={`${control} w-11`}
        >
          {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
        <button type="button" onClick={requestPreciseLocation} disabled={locating} title="Use precise location" aria-label="Use precise location" className={`${control} w-11 disabled:opacity-60`}>
          {locating ? <Loader2 className="h-4 w-4 animate-spin" /> : <LocateFixed className="h-4 w-4" />}
        </button>
      </div>

      {error ? (
        <p role="alert" className="glass absolute right-3 top-full rounded-2xl px-4 py-2 text-sm sm:right-10">
          {error}
        </p>
      ) : null}
    </motion.header>
  );
}
