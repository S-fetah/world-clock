import type { CountryRecord, PhotoVariant, TimeOfDayPhase } from "@/types/country";

export interface ResolvedPhoto {
  variant: PhotoVariant;
  actualPhase: TimeOfDayPhase;
  needsAtmosphericGrade: boolean;
}

const PHASE_QUERY_TEMPLATES: Record<TimeOfDayPhase, (country: string, capital: string) => string> = {
  day: (country, capital) => `${country} ${capital} iconic landmark landscape daylight`,
  evening: (country, capital) => `${country} ${capital} landmark sunset golden hour twilight`,
  night: (country, capital) => `${country} ${capital} skyline landmark night lights`,
};

const PLACE_PHASE_KEYWORD: Record<TimeOfDayPhase, string> = {
  day: "daylight",
  evening: "sunset",
  night: "night",
};

const FALLBACK_WORLD_PHOTO: PhotoVariant = {
  url: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=2400&q=85&auto=format&fit=crop",
  locationName: "Earth Horizon",
};

interface UnsplashPhotoItem {
  premium?: boolean;
  width?: number;
  height?: number;
  slug?: string;
  alt_description?: string | null;
  description?: string | null;
  urls?: { raw?: string; regular?: string };
  user?: { name?: string; links?: { html?: string } };
}

function tokenize(text: string): string[] {
  return text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 3);
}

function scoreUnsplashCandidate(
  item: UnsplashPhotoItem,
  placeTokens: string[],
  countryTokens: string[]
): number {
  const haystack = `${item.alt_description ?? ""} ${item.description ?? ""} ${item.slug ?? ""}`
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

  let score = 0;
  for (const token of placeTokens) {
    if (haystack.includes(token)) score += 10;
  }
  for (const token of countryTokens) {
    if (haystack.includes(token)) score += 2;
  }
  return score;
}

function pickBestUnsplash(
  results: UnsplashPhotoItem[],
  requireFree: boolean,
  place?: string,
  countryName?: string
): UnsplashPhotoItem | null {
  const candidates = results.filter(
    (item) =>
      (!requireFree ||
        (!item.premium &&
          typeof item.urls?.raw === "string" &&
          item.urls.raw.startsWith("https://images.unsplash.com/"))) &&
      typeof item.urls?.raw === "string" &&
      (item.width ?? 1) >= (item.height ?? 1)
  );

  if (candidates.length === 0) return null;
  if (!place) return candidates[0];

  const placeTokens = tokenize(place);
  const countryTokens = countryName ? tokenize(countryName) : [];

  let best: UnsplashPhotoItem | null = null;
  let bestScore = -1;

  for (const item of candidates) {
    const score = scoreUnsplashCandidate(item, placeTokens, countryTokens);
    if (score > bestScore) {
      bestScore = score;
      best = item;
    }
  }

  // Require at least one place-token match when searching a specific place
  return bestScore >= 10 ? best : null;
}

async function queryUnsplashOfficial(
  query: string,
  accessKey: string,
  place?: string,
  countryName?: string
): Promise<PhotoVariant | null> {
  const url = `https://api.unsplash.com/search/photos?query=${encodeURIComponent(query)}&per_page=20&orientation=landscape`;
  const res = await fetch(url, {
    headers: { Authorization: `Client-ID ${accessKey}` },
    next: { revalidate: 86400 },
  });
  if (!res.ok) return null;
  const data = (await res.json()) as { results?: UnsplashPhotoItem[] };
  const hit = pickBestUnsplash(data.results ?? [], false, place, countryName);
  if (!hit?.urls?.raw) return null;
  const baseRaw = hit.urls.raw.split("?")[0];
  return {
    url: `${baseRaw}?w=2400&q=85&auto=format&fit=crop`,
    locationName: hit.alt_description || hit.description || query,
    photographer: hit.user?.name,
    photographerUrl: hit.user?.links?.html,
  };
}

async function queryPexels(query: string, apiKey: string): Promise<PhotoVariant | null> {
  const url = `https://api.pexels.com/v1/search?query=${encodeURIComponent(query)}&per_page=10&orientation=landscape`;
  const res = await fetch(url, {
    headers: { Authorization: apiKey },
    next: { revalidate: 86400 },
  });
  if (!res.ok) return null;
  const data = (await res.json()) as {
    photos?: Array<{
      width: number;
      height: number;
      alt?: string;
      photographer?: string;
      photographer_url?: string;
      src?: { large2x?: string; original?: string };
    }>;
  };
  const hit = data.photos?.find((p) => p.width >= p.height && (p.src?.large2x || p.src?.original));
  if (!hit) return null;
  const imgUrl = hit.src?.original
    ? `${hit.src.original}?auto=compress&cs=tinysrgb&w=2400`
    : hit.src?.large2x;
  if (!imgUrl) return null;
  return {
    url: imgUrl,
    locationName: hit.alt || query,
    photographer: hit.photographer,
    photographerUrl: hit.photographer_url,
  };
}

async function queryUnsplashPublic(
  query: string,
  place?: string,
  countryName?: string
): Promise<PhotoVariant | null> {
  const url = `https://unsplash.com/napi/search/photos?query=${encodeURIComponent(query)}&per_page=20&orientation=landscape`;
  const res = await fetch(url, {
    next: { revalidate: 86400 },
  });
  if (!res.ok) return null;
  const data = (await res.json()) as { results?: UnsplashPhotoItem[] };
  const hit = pickBestUnsplash(data.results ?? [], true, place, countryName);
  if (!hit?.urls?.raw) return null;
  const baseRaw = hit.urls.raw.split("?")[0];
  return {
    url: `${baseRaw}?w=2400&q=85&auto=format&fit=crop`,
    locationName: hit.alt_description || hit.description || query,
    photographer: hit.user?.name,
    photographerUrl: hit.user?.links?.html,
  };
}

async function queryWikimediaPlacePhoto(
  place: string,
  countryName: string
): Promise<PhotoVariant | null> {
  const searchQuery = `${place} ${countryName}`;
  const url = `https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(
    searchQuery
  )}&gsrlimit=5&prop=pageimages&piprop=original&format=json&origin=*`;

  const res = await fetch(url, {
    next: { revalidate: 86400 },
    signal: AbortSignal.timeout(3500),
  });
  if (!res.ok) return null;

  const data = (await res.json()) as {
    query?: {
      pages?: Record<
        string,
        {
          index?: number;
          title?: string;
          original?: { source?: string; width?: number; height?: number };
        }
      >;
    };
  };

  const pages = Object.values(data.query?.pages ?? {}).sort(
    (a, b) => (a.index ?? 99) - (b.index ?? 99)
  );

  for (const page of pages) {
    const orig = page.original;
    if (!orig?.source) continue;
    const lower = orig.source.toLowerCase();
    const isPhoto =
      lower.endsWith(".jpg") ||
      lower.endsWith(".jpeg") ||
      lower.endsWith(".webp");
    const isLandscape = (orig.width ?? 0) >= (orig.height ?? 0);
    if (isPhoto && isLandscape && (orig.width ?? 0) >= 800) {
      return {
        url: orig.source,
        locationName: page.title ?? place,
        photographer: "Wikimedia Commons",
        photographerUrl: "https://commons.wikimedia.org",
      };
    }
  }
  return null;
}

function formatPlaceTitle(place: string): string {
  return place
    .trim()
    .split(/\s+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export async function fetchDynamicCountryPhoto(
  countryName: string,
  capital: string,
  phase: TimeOfDayPhase,
  place?: string
): Promise<ResolvedPhoto> {
  const cleanPlace = place?.trim();
  const targetLocation = cleanPlace || capital;

  const queries = cleanPlace
    ? [
        `${cleanPlace} ${countryName} ${PLACE_PHASE_KEYWORD[phase]}`,
        `${cleanPlace} ${countryName}`,
        cleanPlace,
      ]
    : [
        PHASE_QUERY_TEMPLATES[phase](countryName, capital),
        `${countryName} ${capital} landmark`,
        `${countryName} landscape`,
      ];

  const unsplashKey = process.env.UNSPLASH_ACCESS_KEY;
  const pexelsKey = process.env.PEXELS_API_KEY;

  const displayTarget = cleanPlace
    ? formatPlaceTitle(cleanPlace)
    : targetLocation;
  const cleanLocation =
    displayTarget && displayTarget !== countryName
      ? `${displayTarget}, ${countryName}`
      : countryName;

  for (let i = 0; i < queries.length; i++) {
    const q = queries[i];
    try {
      let variant: PhotoVariant | null = null;
      if (unsplashKey) {
        variant = await queryUnsplashOfficial(q, unsplashKey, cleanPlace, countryName);
      }
      if (!variant && pexelsKey) {
        variant = await queryPexels(q, pexelsKey);
      }
      if (!variant) {
        variant = await queryUnsplashPublic(q, cleanPlace, countryName);
      }
      if (variant) {
        return {
          variant: {
            ...variant,
            locationName: cleanLocation,
          },
          actualPhase: i === 0 ? phase : "day",
          needsAtmosphericGrade: i > 0 && phase !== "day",
        };
      }
    } catch {
      // Continue to next fallback query
    }
  }

  // If searching a specific place and Unsplash had no token-matched photo, try Wikimedia Commons
  if (cleanPlace) {
    try {
      const wikiVariant = await queryWikimediaPlacePhoto(cleanPlace, countryName);
      if (wikiVariant) {
        return {
          variant: {
            ...wikiVariant,
            locationName: cleanLocation,
          },
          actualPhase: "day",
          needsAtmosphericGrade: phase !== "day",
        };
      }
    } catch {
      // Continue to country capital fallback
    }

    // Last-resort capital lookup
    try {
      const fallbackVariant = await queryUnsplashPublic(
        `${countryName} ${capital} landmark`
      );
      if (fallbackVariant) {
        return {
          variant: {
            ...fallbackVariant,
            locationName: cleanLocation,
          },
          actualPhase: "day",
          needsAtmosphericGrade: phase !== "day",
        };
      }
    } catch {
      // Fall through to world fallback
    }
  }

  return {
    variant: {
      ...FALLBACK_WORLD_PHOTO,
      locationName: cleanLocation,
    },
    actualPhase: "day",
    needsAtmosphericGrade: phase !== "day",
  };
}

/**
 * Synchronously resolves curated country photos with Tier-3 atmospheric fallback if a phase is missing.
 */
export function resolveCuratedPhoto(
  country: CountryRecord,
  phase: TimeOfDayPhase
): ResolvedPhoto | null {
  const exact = country.photos?.[phase];
  if (exact) {
    return {
      variant: exact,
      actualPhase: phase,
      needsAtmosphericGrade: false,
    };
  }

  const dayFallback = country.photos?.day ?? country.photos?.evening ?? country.photos?.night;
  if (dayFallback) {
    return {
      variant: dayFallback,
      actualPhase: "day",
      needsAtmosphericGrade: phase !== "day",
    };
  }

  return null;
}

/**
 * Server-side hybrid resolver: curated manifest -> on-demand API -> atmospheric grade.
 */
export async function resolveCountryPhotoServer(
  country: CountryRecord,
  phase: TimeOfDayPhase
): Promise<ResolvedPhoto> {
  const curated = resolveCuratedPhoto(country, phase);
  if (curated) {
    return curated;
  }
  return fetchDynamicCountryPhoto(country.name, country.capital, phase);
}
