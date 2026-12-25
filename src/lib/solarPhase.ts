import { getTimes } from "suncalc";
import { subsolarPoint, sunHeight } from "@/lib/sun";
import type { TimeOfDayPhase } from "@/types/country";

function isValidDate(d: Date | null | undefined): d is Date {
  return d instanceof Date && !Number.isNaN(d.getTime());
}

// Some days have no sunrise or no dusk (polar day and night, far-north summers),
// so judge by how high the sun actually is: golden hour is within 6 degrees of the horizon.
const LOW_SUN = Math.sin((6 * Math.PI) / 180);

function phaseBySunHeight(lat: number, lng: number, date: Date): TimeOfDayPhase {
  const height = sunHeight(lat, lng, subsolarPoint(date));
  if (height > LOW_SUN) return "day";
  return height > -LOW_SUN ? "evening" : "night";
}

/**
 * Computes the solar phase ('day' | 'evening' | 'night') for a given coordinate and timestamp.
 * Uses the sun's height where SunCalc has no sunrise, golden hour or dusk to offer.
 */
export function getSolarPhase(
  lat: number,
  lng: number,
  _timezone: string,
  now: Date = new Date()
): TimeOfDayPhase {
  const times = getTimes(now, lat, lng);
  const { sunriseEnd, goldenHour, dusk } = times;

  if (!isValidDate(sunriseEnd) || !isValidDate(goldenHour) || !isValidDate(dusk)) {
    return phaseBySunHeight(lat, lng, now);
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
