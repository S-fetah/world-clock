"use client";

import { dateFormat } from "@/lib/dateFormat";
import { getSunDay, subsolarPoint } from "@/lib/sun";

interface SunArcProps {
  lat: number;
  lng: number;
  timezone: string;
  date: Date;
  hour12: boolean;
  className?: string;
}

/** Where the sun is between today's sunrise and sunset at this place. */
export function SunArc({ lat, lng, timezone, date, hour12, className = "" }: SunArcProps) {
  const day = getSunDay(lat, lng, date);
  if (!day) {
    // Polar regions: the sun stays up or down all day, depending on which pole it favours.
    const alwaysUp = subsolarPoint(date).lat * lat > 0;
    return (
      <p className={`w-56 text-right text-sm ${className}`}>
        {alwaysUp ? "The sun does not set here today." : "The sun does not rise here today."}
      </p>
    );
  }

  const format = dateFormat({
    timeZone: timezone,
    hour: "2-digit",
    minute: "2-digit",
    hour12,
  });
  const angle = Math.PI * (1 - (day.progress ?? 0));
  const x = 110 + 100 * Math.cos(angle);
  const y = 108 - 100 * Math.sin(angle);
  const minutes = Math.round((day.sunset.getTime() - day.sunrise.getTime()) / 60_000);

  return (
    <figure className={`w-56 ${className}`}>
      <svg viewBox="0 0 220 118" className="w-full overflow-visible" aria-hidden="true">
        <path d="M10 108 A100 100 0 0 1 210 108" fill="none" stroke="currentColor" strokeOpacity="0.35" strokeDasharray="2 5" />
        {day.progress !== null ? (
          <>
            <path suppressHydrationWarning d={`M10 108 A100 100 0 0 1 ${x} ${y}`} fill="none" className="stroke-sun" strokeWidth="2" />
            <circle suppressHydrationWarning cx={x} cy={y} r="14" className="fill-sun" opacity="0.25" />
            <circle suppressHydrationWarning cx={x} cy={y} r="6" className="fill-sun" />
          </>
        ) : null}
        <line x1="0" x2="220" y1="108" y2="108" stroke="currentColor" strokeOpacity="0.5" />
      </svg>
      <figcaption className="mt-2 flex justify-between text-sm tabular-nums">
        <span suppressHydrationWarning>
          <span className="block text-xs opacity-65">Sunrise</span>
          {format.format(day.sunrise)}
        </span>
        <span suppressHydrationWarning className="text-center">
          <span className="block text-xs opacity-65">Daylight</span>
          {Math.floor(minutes / 60)} h {minutes % 60} min
        </span>
        <span suppressHydrationWarning className="text-right">
          <span className="block text-xs opacity-65">Sunset</span>
          {format.format(day.sunset)}
        </span>
      </figcaption>
    </figure>
  );
}
