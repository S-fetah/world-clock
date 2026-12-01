import assert from "node:assert/strict";
import { getTimes } from "suncalc";

function getSolarPhaseTest(lat, lng, timezone, now) {
  const times = getTimes(now, lat, lng);
  const { sunriseEnd, goldenHour, dusk } = times;
  const valid =
    sunriseEnd instanceof Date &&
    !Number.isNaN(sunriseEnd.getTime()) &&
    goldenHour instanceof Date &&
    !Number.isNaN(goldenHour.getTime()) &&
    dusk instanceof Date &&
    !Number.isNaN(dusk.getTime());

  if (!valid) {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: timezone,
      hour: "numeric",
      minute: "numeric",
      hour12: false,
    }).formatToParts(now);
    const hour = Number.parseInt(parts.find((p) => p.type === "hour")?.value ?? "12", 10) % 24;
    const minute = Number.parseInt(parts.find((p) => p.type === "minute")?.value ?? "0", 10);
    const total = hour * 60 + minute;
    if (total >= 420 && total < 1020) return "day";
    if (total >= 1020 && total < 1230) return "evening";
    return "night";
  }

  const ts = now.getTime();
  if (ts >= sunriseEnd.getTime() && ts < goldenHour.getTime()) return "day";
  if (ts >= goldenHour.getTime() && ts < dusk.getTime()) return "evening";
  return "night";
}

// 1. Tokyo at 12:00 JST (03:00 UTC) -> day
assert.equal(
  getSolarPhaseTest(35.6762, 139.6503, "Asia/Tokyo", new Date("2026-06-15T03:00:00Z")),
  "day"
);

// 2. Tokyo at 02:00 JST (17:00 UTC) -> night
assert.equal(
  getSolarPhaseTest(35.6762, 139.6503, "Asia/Tokyo", new Date("2026-06-15T17:00:00Z")),
  "night"
);

// 3. Polar summer fallback (Svalbard 78.22N, 15.65E in June at 12:00 UTC -> day via fallback)
assert.equal(
  getSolarPhaseTest(78.2232, 15.6267, "Arctic/Longyearbyen", new Date("2026-06-21T12:00:00Z")),
  "day"
);

// 4. Polar winter fallback (Svalbard in Dec at 23:00 UTC -> night via fallback)
assert.equal(
  getSolarPhaseTest(78.2232, 15.6267, "Arctic/Longyearbyen", new Date("2026-12-21T23:00:00Z")),
  "night"
);

console.log("All solarPhase unit assertions passed.");
