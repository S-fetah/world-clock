import { getTimes } from "suncalc";
import type { TimeOfDayPhase } from "@/types/country";

function isValidDate(d: Date | null | undefined): d is Date {
  return d instanceof Date && !Number.isNaN(d.getTime());
}

function getLocalHourMinute(date: Date, timezone: string): { hour: number; minute: number } {
  try {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: timezone,
      hour: "numeric",
      minute: "numeric",
      hour12: false,
    }).formatToParts(date);

    const hourPart = parts.find((p) => p.type === "hour")?.value ?? "12";
    const minutePart = parts.find((p) => p.type === "minute")?.value ?? "0";
    const hour = Number.parseInt(hourPart, 10) % 24;
    const minute = Number.parseInt(minutePart, 10);
    return { hour, minute };
  } catch {
    return { hour: date.getUTCHours(), minute: date.getUTCMinutes() };
  }
}

function fallbackPhaseByLocalTime(date: Date, timezone: string): TimeOfDayPhase {
  const { hour, minute } = getLocalHourMinute(date, timezone);
  const totalMinutes = hour * 60 + minute;

  // 07:00 - 16:59 -> day
  if (totalMinutes >= 7 * 60 && totalMinutes < 17 * 60) {
    return "day";
  }
  // 17:00 - 20:29 -> evening
  if (totalMinutes >= 17 * 60 && totalMinutes < 20 * 60 + 30) {
    return "evening";
  }
  // 20:30 - 06:59 -> night
  return "night";
}

/**
 * Computes the solar phase ('day' | 'evening' | 'night') for a given coordinate and timestamp.
 * Falls back to local hour thresholds in polar regions where SunCalc yields Invalid Date.
 */
export function getSolarPhase(
  lat: number,
  lng: number,
  timezone: string,
  now: Date = new Date()
): TimeOfDayPhase {
  const times = getTimes(now, lat, lng);
  const { sunriseEnd, goldenHour, dusk } = times;

  if (!isValidDate(sunriseEnd) || !isValidDate(goldenHour) || !isValidDate(dusk)) {
    return fallbackPhaseByLocalTime(now, timezone);
  }

  const ts = now.getTime();
  if (ts >= sunriseEnd.getTime() && ts < goldenHour.getTime()) {
    return "day";
  }
  if (ts >= goldenHour.getTime() && ts < dusk.getTime()) {
    return "evening";
  }
  return "night";
}
