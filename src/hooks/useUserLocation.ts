"use client";

import { useCallback, useState } from "react";
import { findNearestCountry } from "@/lib/geolocation";
import type { CountryRecord } from "@/types/country";

export function useUserLocation(onResolved?: (country: CountryRecord) => void) {
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const requestPreciseLocation = useCallback(() => {
    if (typeof window === "undefined" || !("geolocation" in navigator)) {
      setError("Geolocation is unavailable in this browser.");
      return;
    }

    setLocating(true);
    setError(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const nearest = findNearestCountry(
          position.coords.latitude,
          position.coords.longitude
        );
        setLocating(false);
        onResolved?.(nearest);
      },
      () => {
        setLocating(false);
        setError("Location permission was denied.");
      },
      {
        enableHighAccuracy: false,
        timeout: 8000,
        maximumAge: 300000,
      }
    );
  }, [onResolved]);

  return {
    locating,
    error,
    requestPreciseLocation,
  };
}
