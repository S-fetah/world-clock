"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { Compass, Loader2, Moon, Search, Sun } from "lucide-react";
import { useClockPreferences } from "@/context/ClockPreferencesContext";
import { useUserLocation } from "@/hooks/useUserLocation";

export function TopNav() {
  const {
    hour12,
    toggleHour12,
    theme,
    toggleTheme,
    openSearch,
    setHeroCountryOverride,
  } = useClockPreferences();
  const { locating, requestPreciseLocation } = useUserLocation((country) => {
    setHeroCountryOverride(country);
  });

  const [scrolledPastHero, setScrolledPastHero] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolledPastHero(window.scrollY > window.innerHeight * 0.72);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const useLightHud = scrolledPastHero && theme === "light";

  const pillClass = useLightHud
    ? "border-black/10 bg-white/80 text-[#111318] hover:bg-white shadow-lg"
    : "border-white/15 bg-white/10 text-white/90 hover:bg-white/20 shadow-2xl";

  return (
    <motion.header
      initial={{ opacity: 0, y: -16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.65, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
      style={{ viewTransitionName: "top-nav" }}
      className={`fixed inset-x-0 top-0 z-40 flex items-center justify-between gap-3 px-5 py-4 transition-colors duration-300 sm:px-8 sm:py-5 ${
        scrolledPastHero
          ? theme === "light"
            ? "bg-[#F5F4F0]/75 backdrop-blur-md"
            : "bg-[#08090C]/65 backdrop-blur-md"
          : ""
      }`}
    >
      {/* Left: Minimal tracked wordmark */}
      <Link
        href="/"
        className={`text-[11px] font-medium tracking-[0.26em] uppercase transition-colors sm:text-xs ${
          useLightHud ? "text-[#111318]" : "text-white/90"
        }`}
      >
        HORIZON{" "}
        <span className={useLightHud ? "text-black/30" : "text-white/40"}>
          ·
        </span>{" "}
        CLOCK
      </Link>

      {/* Center: Floating frosted-glass search pill */}
      <button
        type="button"
        onClick={openSearch}
        aria-label="Search 195 countries or cities"
        className={`group flex flex-1 max-w-md items-center justify-between gap-3 rounded-full border px-4 py-2 text-left text-xs backdrop-blur-xl transition-all ${pillClass}`}
      >
        <span className="flex items-center gap-2.5 truncate">
          <Search
            className={`h-3.5 w-3.5 shrink-0 transition-colors ${
              useLightHud
                ? "text-black/60 group-hover:text-black"
                : "text-white/70 group-hover:text-white"
            }`}
            strokeWidth={1.5}
          />
          <span
            className={`truncate ${
              useLightHud ? "text-black/70" : "text-white/75 group-hover:text-white"
            }`}
          >
            Search 195 countries or cities...
          </span>
        </span>
        <kbd
          className={`hidden shrink-0 rounded-full border px-2 py-0.5 font-mono text-[10px] tracking-wider sm:inline-block ${
            useLightHud
              ? "border-black/10 bg-black/5 text-black/60"
              : "border-white/15 bg-white/10 text-white/70"
          }`}
        >
          ⌘K
        </kbd>
      </button>

      {/* Right: 12H / 24H toggle, Theme toggle, and precise-location trigger */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={toggleHour12}
          aria-label="Toggle 12-hour or 24-hour clock format"
          className={`rounded-full border px-3 py-1.5 text-[11px] font-medium tracking-[0.16em] uppercase backdrop-blur-xl transition-colors ${pillClass}`}
        >
          {hour12 ? "12H" : "24H"}
        </button>

        <button
          type="button"
          onClick={toggleTheme}
          title={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
          aria-label={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
          className={`inline-flex h-8 w-8 items-center justify-center rounded-full border backdrop-blur-xl transition-colors ${pillClass}`}
        >
          {theme === "dark" ? (
            <Sun className="h-3.5 w-3.5" strokeWidth={1.5} />
          ) : (
            <Moon className="h-3.5 w-3.5" strokeWidth={1.5} />
          )}
        </button>

        <button
          type="button"
          onClick={requestPreciseLocation}
          disabled={locating}
          title="Use precise location"
          aria-label="Use precise location"
          className={`inline-flex h-8 w-8 items-center justify-center rounded-full border backdrop-blur-xl transition-colors disabled:opacity-60 ${pillClass}`}
        >
          {locating ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.5} />
          ) : (
            <Compass className="h-3.5 w-3.5" strokeWidth={1.5} />
          )}
        </button>
      </div>
    </motion.header>
  );
}
