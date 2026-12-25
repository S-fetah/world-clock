import { dateFormat } from "@/lib/dateFormat";
import { getTimes } from "suncalc";

const RAD = Math.PI / 180;

/** Point on Earth where the sun is directly overhead (accurate to about a degree). */
export function subsolarPoint(date: Date): { lat: number; lng: number } {
  const start = Date.UTC(date.getUTCFullYear(), 0, 1);
  const day = (date.getTime() - start) / 86_400_000;
  const lat = -23.44 * Math.cos(RAD * (360 / 365) * (day + 10));
  const b = RAD * (360 / 365) * (day - 81);
  const eqTimeMinutes = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b);
  const hours = date.getUTCHours() + date.getUTCMinutes() / 60;
  const lng = -15 * (hours - 12 + eqTimeMinutes / 60);
  return { lat, lng: ((((lng + 180) % 360) + 360) % 360) - 180 };
}

/** Sine of the sun's altitude: > 0 is daylight, around 0 is twilight. */
export function sunHeight(lat: number, lng: number, sun: { lat: number; lng: number }): number {
  return (
    Math.sin(lat * RAD) * Math.sin(sun.lat * RAD) +
    Math.cos(lat * RAD) * Math.cos(sun.lat * RAD) * Math.cos((lng - sun.lng) * RAD)
  );
}

export interface SunDay {
  sunrise: Date;
  sunset: Date;
  /** 0..1 across the daylight arc, null while the sun is down. */
  progress: number | null;
}

/** Today's sunrise and sunset; null during polar day or night. */
export function getSunDay(lat: number, lng: number, now: Date): SunDay | null {
  const { sunrise, sunset } = getTimes(now, lat, lng);
  if (!sunrise || !sunset || Number.isNaN(sunrise.getTime()) || Number.isNaN(sunset.getTime())) {
    return null;
  }
  const t = (now.getTime() - sunrise.getTime()) / (sunset.getTime() - sunrise.getTime());
  return { sunrise, sunset, progress: t >= 0 && t <= 1 ? t : null };
}

function offsetMinutes(timezone: string | undefined, date: Date): number {
  const parts = dateFormat({
    timeZone: timezone,
    hourCycle: "h23",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
  }).formatToParts(date);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  const local = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"));
  return Math.round((local - Math.floor(date.getTime() / 60_000) * 60_000) / 60_000);
}

/** "3 h ahead of you", "Same time as you". `viewer` defaults to the browser zone. */
export function describeOffset(timezone: string, date: Date, viewer?: string): string {
  const diff = offsetMinutes(timezone, date) - offsetMinutes(viewer, date);
  if (diff === 0) return "Same time as you";
  const abs = Math.abs(diff);
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  const amount = [h ? `${h} h` : "", m ? `${m} min` : ""].filter(Boolean).join(" ");
  return `${amount} ${diff > 0 ? "ahead of" : "behind"} you`;
}
