"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import type { CountryRecord } from "@/types/country";

const HOUR12_STORAGE_KEY = "horizon_hour12_v1";
const HOUR12_EVENT = "horizon:hour12-updated";

const THEME_STORAGE_KEY = "horizon_theme_v1";
const THEME_EVENT = "horizon:theme-updated";

export type ThemeMode = "dark" | "light";

function getHour12Snapshot(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(HOUR12_STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

function subscribeHour12(callback: () => void): () => void {
  const onStorage = (e: StorageEvent) => {
    if (e.key === HOUR12_STORAGE_KEY) callback();
  };
  const onCustom = () => callback();
  window.addEventListener("storage", onStorage);
  window.addEventListener(HOUR12_EVENT, onCustom);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(HOUR12_EVENT, onCustom);
  };
}

function getThemeSnapshot(): ThemeMode {
  if (typeof window === "undefined") return "dark";
  try {
    return window.localStorage.getItem(THEME_STORAGE_KEY) === "light"
      ? "light"
      : "dark";
  } catch {
    return "dark";
  }
}

function subscribeTheme(callback: () => void): () => void {
  const onStorage = (e: StorageEvent) => {
    if (e.key === THEME_STORAGE_KEY) callback();
  };
  const onCustom = () => callback();
  window.addEventListener("storage", onStorage);
  window.addEventListener(THEME_EVENT, onCustom);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(THEME_EVENT, onCustom);
  };
}

interface ClockPreferencesContextValue {
  hour12: boolean;
  toggleHour12: () => void;
  theme: ThemeMode;
  toggleTheme: () => void;
  isSearchOpen: boolean;
  openSearch: () => void;
  closeSearch: () => void;
  /** Minutes added to "now" by the time-travel slider. */
  timeShift: number;
  setTimeShift: (minutes: number) => void;
  heroCountryOverride: CountryRecord | null;
  setHeroCountryOverride: (country: CountryRecord | null) => void;
}

const ClockPreferencesContext = createContext<ClockPreferencesContextValue | null>(
  null
);

export function ClockPreferencesProvider({ children }: { children: ReactNode }) {
  const hour12 = useSyncExternalStore(
    subscribeHour12,
    getHour12Snapshot,
    () => false
  );
  const theme = useSyncExternalStore<ThemeMode>(
    subscribeTheme,
    getThemeSnapshot,
    () => "dark"
  );

  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [timeShift, setTimeShift] = useState(0);
  const [heroCountryOverride, setHeroCountryOverride] =
    useState<CountryRecord | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "light") {
      root.classList.remove("dark");
      root.classList.add("light");
    } else {
      root.classList.remove("light");
      root.classList.add("dark");
    }
  }, [theme]);

  const toggleHour12 = useCallback(() => {
    const next = !getHour12Snapshot();
    try {
      window.localStorage.setItem(HOUR12_STORAGE_KEY, String(next));
      window.dispatchEvent(new CustomEvent(HOUR12_EVENT));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const toggleTheme = useCallback(() => {
    const next: ThemeMode = getThemeSnapshot() === "dark" ? "light" : "dark";
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
      window.dispatchEvent(new CustomEvent(THEME_EVENT));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const openSearch = useCallback(() => setIsSearchOpen(true), []);
  const closeSearch = useCallback(() => setIsSearchOpen(false), []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <ClockPreferencesContext.Provider
      value={{
        hour12,
        toggleHour12,
        theme,
        toggleTheme,
        isSearchOpen,
        openSearch,
        closeSearch,
        timeShift,
        setTimeShift,
        heroCountryOverride,
        setHeroCountryOverride,
      }}
    >
      {children}
    </ClockPreferencesContext.Provider>
  );
}

export function useClockPreferences(): ClockPreferencesContextValue {
  const ctx = useContext(ClockPreferencesContext);
  if (!ctx) {
    throw new Error(
      "useClockPreferences must be used within a ClockPreferencesProvider"
    );
  }
  return ctx;
}
