import { ALL_COUNTRIES, getCountryByIso2 } from "@/data/all-countries";
import type { CountryRecord } from "@/types/country";

const DEFAULT_FALLBACK_ISO2 = "CH";

function isValidIso2(code: string | null | undefined): code is string {
  if (!code) return false;
  const upper = code.trim().toUpperCase();
  return upper.length === 2 && upper !== "XX" && upper !== "T1";
}

export async function detectVisitorCountryFromHeaders(
  headerStore: Pick<Headers, "get">
): Promise<{ country: CountryRecord; source: "edge-header" | "ipwho" | "fallback" }> {
  const vercelIso = headerStore.get("x-vercel-ip-country");
  if (isValidIso2(vercelIso)) {
    const match = getCountryByIso2(vercelIso);
    if (match) {
      return { country: match, source: "edge-header" };
    }
  }

  const cfIso = headerStore.get("cf-ipcountry");
  if (isValidIso2(cfIso)) {
    const match = getCountryByIso2(cfIso);
    if (match) {
      return { country: match, source: "edge-header" };
    }
  }

  try {
    const forwardedFor = headerStore.get("x-forwarded-for")?.split(",")[0]?.trim();
    const isLocalIp =
      !forwardedFor ||
      forwardedFor === "::1" ||
      forwardedFor === "127.0.0.1" ||
      forwardedFor.startsWith("192.168.") ||
      forwardedFor.startsWith("10.");

    const endpoint = isLocalIp
      ? "https://ipwho.is/"
      : `https://ipwho.is/${encodeURIComponent(forwardedFor)}`;

    const res = await fetch(endpoint, {
      signal: AbortSignal.timeout(1800),
      next: { revalidate: 300 },
    });

    if (res.ok) {
      const data = (await res.json()) as { success?: boolean; country_code?: string };
      if (data.success !== false && isValidIso2(data.country_code)) {
        const match = getCountryByIso2(data.country_code);
        if (match) {
          return { country: match, source: "ipwho" };
        }
      }
    }
  } catch {
    // Fall through to default scenic fallback
  }

  const fallback =
    getCountryByIso2(DEFAULT_FALLBACK_ISO2) ?? ALL_COUNTRIES[0];
  return { country: fallback, source: "fallback" };
}

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function haversineDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function findNearestCountry(lat: number, lng: number): CountryRecord {
  let best = ALL_COUNTRIES[0];
  let minDistance = Number.POSITIVE_INFINITY;

  for (const country of ALL_COUNTRIES) {
    const dist = haversineDistanceKm(
      lat,
      lng,
      country.coordinates.lat,
      country.coordinates.lng
    );
    if (dist < minDistance) {
      minDistance = dist;
      best = country;
    }
  }

  return best;
}
