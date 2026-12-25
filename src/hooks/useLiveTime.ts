"use client";

import { dateFormat } from "@/lib/dateFormat";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useClockPreferences } from "@/context/ClockPreferencesContext";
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
  /** The instant being shown, including the time-travel shift. */
  date: Date;
}

function formatClockParts(
  date: Date,
  timezone: string,
  hour12: boolean,
  includeSeconds: boolean
): { timeString: string; dayPeriod: string | null; dateSubtitle: string } {
  try {
    const timeFormatter = dateFormat({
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

    const dateFormatter = dateFormat({
      timeZone: timezone,
      weekday: "long",
      month: "short",
      day: "numeric",
    });

    return {
      timeString: segments.join(""),
      dayPeriod,
      dateSubtitle: dateFormatter.format(date),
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
  const { timeShift } = useClockPreferences();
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
      // Clocks without seconds only need to wake when the minute turns.
      const period = includeSeconds ? 1000 : 60_000;
      const delay = period - (current % period) + 10;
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
  }, [includeSeconds]);

  return useMemo(() => {
    const date = new Date(nowMs + timeShift * 60_000);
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
      date,
    };
  }, [nowMs, timezone, lat, lng, hour12, includeSeconds, mounted, timeShift]);
}
