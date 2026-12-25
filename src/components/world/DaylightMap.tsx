"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import landDots from "@/data/land-dots.json";
import { ALL_COUNTRIES } from "@/data/all-countries";
import { useClockPreferences } from "@/context/ClockPreferencesContext";
import { subsolarPoint, sunHeight } from "@/lib/sun";
import type { CountryRecord } from "@/types/country";

const LAT_TOP = 84;
const LAT_SPAN = 144;
const SHIFT_LIMIT = 12 * 60;

const project = (lat: number, lng: number, w: number, h: number) =>
  [((lng + 180) / 360) * w, ((LAT_TOP - lat) / LAT_SPAN) * h] as const;

// Re-render once a minute; the server snapshot keeps hydration stable.
const subscribeMinute = (cb: () => void) => {
  const id = setInterval(cb, 15_000);
  return () => clearInterval(id);
};
const getMinute = () => Math.floor(Date.now() / 60_000);

interface Hover {
  country: CountryRecord;
  x: number;
  y: number;
}

export function DaylightMap({ initialTimestamp }: { initialTimestamp: number }) {
  const router = useRouter();
  const { timeShift, setTimeShift, hour12, theme } = useClockPreferences();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [width, setWidth] = useState(0);
  const [hover, setHover] = useState<Hover | null>(null);
  const minute = useSyncExternalStore(subscribeMinute, getMinute, () => Math.floor(initialTimestamp / 60_000));
  const date = new Date((minute + timeShift) * 60_000);
  const height = (width * LAT_SPAN) / 360;

  // The shift belongs to this page: never carry a pretend time to another route.
  useEffect(() => () => setTimeShift(0), [setTimeShift]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || !width) return;
    // Next frame: the theme class is applied by a parent effect, which runs after this one.
    const frame = requestAnimationFrame(() => {
      const ratio = window.devicePixelRatio || 1;
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      ctx.scale(ratio, ratio);

      const css = getComputedStyle(document.documentElement);
      const night = css.getPropertyValue("--land-night");
      const day = css.getPropertyValue("--land-day");
      const twilight = css.getPropertyValue("--twilight");
      const sun = subsolarPoint(new Date((minute + timeShift) * 60_000));

      // Glow where the sun is overhead.
      const [sx, sy] = project(sun.lat, sun.lng, width, height);
      for (const x of [sx - width, sx, sx + width]) {
        const glow = ctx.createRadialGradient(x, sy, 0, x, sy, width * 0.24);
        glow.addColorStop(0, "rgba(255,170,90,0.26)");
        glow.addColorStop(1, "rgba(255,170,90,0)");
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, width, height);
      }

      // One path per light level: three fills instead of three thousand.
      const radius = Math.max(1, width / 420);
      const paths = [new Path2D(), new Path2D(), new Path2D()];
      for (let i = 0; i < landDots.length; i += 2) {
        const lng = landDots[i];
        const lat = landDots[i + 1];
        const h = sunHeight(lat, lng, sun);
        const path = paths[h > 0.1 ? 0 : h > -0.1 ? 1 : 2];
        const [x, y] = project(lat, lng, width, height);
        path.moveTo(x + radius, y);
        path.arc(x, y, radius, 0, Math.PI * 2);
      }
      [day, twilight, night].forEach((color, i) => {
        ctx.fillStyle = color;
        ctx.fill(paths[i]);
      });

      // The sun itself.
      ctx.fillStyle = "#ffb35c";
      ctx.beginPath();
      ctx.arc(sx, sy, Math.max(5, width / 130), 0, Math.PI * 2);
      ctx.fill();
    });
    return () => cancelAnimationFrame(frame);
  }, [width, height, minute, timeShift, theme]);

  const nearest = (e: React.PointerEvent | React.MouseEvent): Hover | null => {
    const box = canvasRef.current!.getBoundingClientRect();
    const px = e.clientX - box.left;
    const py = e.clientY - box.top;
    let best: Hover | null = null;
    let bestDist = 18 ** 2;
    for (const country of ALL_COUNTRIES) {
      const [x, y] = project(country.coordinates.lat, country.coordinates.lng, box.width, box.height);
      const dist = (x - px) ** 2 + (y - py) ** 2;
      if (dist < bestDist) {
        bestDist = dist;
        best = { country, x, y };
      }
    }
    return best;
  };

  const timeIn = (timezone: string) =>
    new Intl.DateTimeFormat("en-US", { timeZone: timezone, hour: "2-digit", minute: "2-digit", hour12 }).format(date);

  const shiftLabel =
    timeShift === 0
      ? "Right now"
      : `${Math.abs(timeShift) / 60} h ${timeShift > 0 ? "from now" : "ago"}`;

  return (
    <section id="planet" aria-labelledby="planet-title" className="mx-auto max-w-[1600px] px-5 py-24 sm:px-10 sm:py-36">
      <div className="mb-12 flex flex-wrap items-end justify-between gap-6">
        <h2 id="planet-title" className="max-w-3xl text-5xl font-semibold leading-[0.95] tracking-[-0.03em] sm:text-7xl lg:text-8xl">
          Half the world is asleep
        </h2>
        <p className="max-w-sm text-lg leading-relaxed text-muted">
          Solid dots are in daylight, faded ones are in the dark, orange ones are passing through dawn or dusk. Drag the slider and watch the night move.
        </p>
      </div>

      <div className="relative">
        <canvas
          ref={canvasRef}
          role="img"
          aria-label="World map showing where it is currently day and night"
          className={`block w-full [mask-image:linear-gradient(transparent,#000_8%,#000_90%,transparent)] ${hover ? "cursor-pointer" : ""}`}
          style={{ aspectRatio: `360 / ${LAT_SPAN}` }}
          onPointerMove={(e) => e.pointerType === "mouse" && setHover(nearest(e))}
          onPointerLeave={(e) => e.pointerType === "mouse" && setHover(null)}
          onClick={(e) => {
            const hit = nearest(e);
            // Touch: the first tap names the country, a second tap opens it.
            const touch = (e.nativeEvent as PointerEvent).pointerType === "touch";
            if (hit && touch && hover?.country !== hit.country) setHover(hit);
            else if (hit) router.push(`/country/${hit.country.slug}`);
          }}
        />
        {hover ? (
          <div
            className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-[calc(100%+14px)] whitespace-nowrap rounded-2xl border border-line bg-panel px-4 py-2.5 shadow-2xl"
            style={{ left: Math.min(Math.max(hover.x, 80), width - 80), top: hover.y }}
          >
            <p className="text-sm text-muted">{hover.country.name}</p>
            <p className="font-display text-2xl tabular-nums">{timeIn(hover.country.primaryTimezone)}</p>
          </div>
        ) : null}
      </div>

      <div className="mt-8 grid items-center gap-x-8 gap-y-3 sm:grid-cols-[14rem_1fr_auto]">
        <p className="font-display text-3xl font-medium" aria-live="polite">
          {shiftLabel}
        </p>
        <input
          type="range"
          className="scrubber"
          min={-SHIFT_LIMIT}
          max={SHIFT_LIMIT}
          step={30}
          value={timeShift}
          onChange={(e) => setTimeShift(Number(e.target.value))}
          aria-label="Travel through time"
          aria-valuetext={shiftLabel}
        />
        <button
          type="button"
          onClick={() => setTimeShift(0)}
          disabled={timeShift === 0}
          className="rounded-full border border-line px-5 py-2.5 text-sm font-medium transition-colors hover:bg-ink hover:text-canvas disabled:pointer-events-none disabled:opacity-40"
        >
          Back to now
        </button>
      </div>

      {/* Follows the reader so shifted clocks elsewhere on the page are never mistaken for live ones. */}
      {timeShift !== 0 ? (
        <button
          type="button"
          onClick={() => setTimeShift(0)}
          className="fixed bottom-4 left-1/2 z-40 -translate-x-1/2 whitespace-nowrap rounded-full bg-[var(--twilight)] px-5 py-3 text-sm font-semibold text-[#060a17] shadow-2xl"
        >
          Showing {shiftLabel}. Return to live
        </button>
      ) : null}
    </section>
  );
}
