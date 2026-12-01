"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { getSolarPhase } from "@/lib/solarPhase";
import type { TimeOfDayPhase } from "@/types/country";

export interface UseLiveTimeOptions {
  timezone: string;
  lat: number;
  lng: number;
  hour12?: boolean;
  includeSeconds?: boolean;
  initialTimestamp?: number;
}

export interface LiveTimeState {
  timeString: string;
  dayPeriod: string | null;
  dateSubtitle: string;
  phase: TimeOfDayPhase;
  mounted: boolean;
}

function formatClockParts(
  date: Date,
  timezone: string,
  hour12: boolean,
  includeSeconds: boolean
): { timeString: string; dayPeriod: string | null; dateSubtitle: string } {
  try {
    const timeFormatter = new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      hour: "2-digit",
      minute: "2-digit",
      ...(includeSeconds ? { second: "2-digit" } : {}),
      hour12,
    });

    const parts = timeFormatter.formatToParts(date);
    let dayPeriod: string | null = null;
    const segments: string[] = [];

    for (const part of parts) {
      if (part.type === "dayPeriod") {
        dayPeriod = part.value.toUpperCase();
      } else if (
        part.type === "hour" ||
        part.type === "minute" ||
        part.type === "second" ||
        part.type === "literal"
      ) {
        const trimmed = part.value;
        // Skip trailing space before AM/PM
        if (part.type === "literal" && trimmed.trim() === "") continue;
        segments.push(trimmed);
      }
    }

    const dateFormatter = new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      weekday: "long",
      month: "short",
      day: "numeric",
    });

    return {
      timeString: segments.join(""),
      dayPeriod,
      dateSubtitle: dateFormatter.format(date).toUpperCase(),
    };
  } catch {
    return {
      timeString: "--:--",
      dayPeriod: null,
      dateSubtitle: "",
    };
  }
}

const subscribeNoop = () => () => {};

export function useLiveTime({
  timezone,
  lat,
  lng,
  hour12 = false,
  includeSeconds = false,
  initialTimestamp,
}: UseLiveTimeOptions): LiveTimeState {
  const [nowMs, setNowMs] = useState<number>(() => initialTimestamp ?? Date.now());
  const mounted = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false
  );

  useEffect(() => {
    let timerId: ReturnType<typeof setTimeout>;
    const syncTimer = setTimeout(() => {
      setNowMs(Date.now());
    }, 0);

    const scheduleNextTick = () => {
      const current = Date.now();
      const delay = 1000 - (current % 1000) + 10;
      timerId = setTimeout(() => {
        setNowMs(Date.now());
        scheduleNextTick();
      }, delay);
    };

    scheduleNextTick();
    return () => {
      clearTimeout(syncTimer);
      clearTimeout(timerId);
    };
  }, []);

  return useMemo(() => {
    const date = new Date(nowMs);
    const { timeString, dayPeriod, dateSubtitle } = formatClockParts(
      date,
      timezone,
      hour12,
      includeSeconds
    );
    const phase = getSolarPhase(lat, lng, timezone, date);

    return {
      timeString,
      dayPeriod,
      dateSubtitle,
      phase,
      mounted,
    };
  }, [nowMs, timezone, lat, lng, hour12, includeSeconds, mounted]);
}
