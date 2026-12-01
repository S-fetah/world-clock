"use client";

import { useCallback, useSyncExternalStore } from "react";

const FAVORITES_STORAGE_KEY = "horizon_favorites_v1";
const FAVORITES_EVENT = "horizon:favorites-updated";

let cachedRaw: string | null = null;
let cachedParsed: string[] = [];
const EMPTY_FAVORITES: string[] = [];

function getFavoritesSnapshot(): string[] {
  if (typeof window === "undefined") return EMPTY_FAVORITES;
  try {
    const raw = window.localStorage.getItem(FAVORITES_STORAGE_KEY);
    if (raw === cachedRaw) return cachedParsed;
    cachedRaw = raw;
    if (!raw) {
      cachedParsed = EMPTY_FAVORITES;
      return cachedParsed;
    }
    const parsed = JSON.parse(raw);
    cachedParsed = Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string")
      : EMPTY_FAVORITES;
    return cachedParsed;
  } catch {
    return EMPTY_FAVORITES;
  }
}

function getServerSnapshot(): string[] {
  return EMPTY_FAVORITES;
}

function subscribeFavorites(callback: () => void): () => void {
  const onStorage = (e: StorageEvent) => {
    if (e.key === FAVORITES_STORAGE_KEY) callback();
  };
  const onCustom = () => callback();
  window.addEventListener("storage", onStorage);
  window.addEventListener(FAVORITES_EVENT, onCustom);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(FAVORITES_EVENT, onCustom);
  };
}

const subscribeNoop = () => () => {};

export function useFavorites() {
  const favorites = useSyncExternalStore(
    subscribeFavorites,
    getFavoritesSnapshot,
    getServerSnapshot
  );
  const hydrated = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false
  );

  const isFavorite = useCallback(
    (slug: string) => favorites.includes(slug),
    [favorites]
  );

  const toggleFavorite = useCallback((slug: string) => {
    const current = getFavoritesSnapshot();
    const exists = current.includes(slug);
    const next = exists
      ? current.filter((item) => item !== slug)
      : [slug, ...current];
    try {
      const serialized = JSON.stringify(next);
      cachedRaw = serialized;
      cachedParsed = next;
      window.localStorage.setItem(FAVORITES_STORAGE_KEY, serialized);
      window.dispatchEvent(new CustomEvent(FAVORITES_EVENT));
    } catch {
      // Ignore storage quota / privacy mode errors
    }
    return !exists;
  }, []);

  return {
    favorites,
    hydrated,
    isFavorite,
    toggleFavorite,
  };
}
