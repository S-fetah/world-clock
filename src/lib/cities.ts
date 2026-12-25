// Server only: 135k GeoNames places are far too big to ship to the browser.
import allCities from "all-the-cities";
import tzLookup from "tz-lookup";
import worldCountries from "world-countries";
import type { CityResult } from "@/types/place";

export const normalize = (text: string) =>
  text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f'’`]/g, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

// Same exclusion as the country list in data/all-countries.ts.
const COUNTRIES = new Map(
  worldCountries.filter((c) => c.cca2 !== "IL").map((c) => [c.cca2, c.name.common])
);

type Row = (typeof allCities)[number];
let index: Array<{ row: Row; name: string; alt: string; country: string }> | null = null;

function getIndex() {
  index ??= allCities
    .filter((row) => COUNTRIES.has(row.country))
    .map((row) => ({
      row,
      name: normalize(row.name),
      alt: normalize(row.altName ?? ""),
      country: normalize(COUNTRIES.get(row.country)!),
    }));
  return index;
}

function toResult(row: Row): CityResult {
  const [lng, lat] = row.loc.coordinates;
  return {
    id: row.cityId,
    name: row.name,
    iso2: row.country,
    country: COUNTRIES.get(row.country)!,
    population: row.population,
    lat,
    lng,
    timezone: tzLookup(lat, lng),
  };
}

function scoreName(name: string, query: string): number {
  if (!name) return 0;
  if (name === query) return 4;
  if (name.startsWith(query)) return 3;
  if (name.includes(` ${query}`)) return 2;
  return query.length >= 4 && name.includes(query) ? 1 : 0;
}

function match(cityQuery: string, countryQuery: string, limit: number): Row[] {
  const hits: Array<{ row: Row; score: number }> = [];
  for (const entry of getIndex()) {
    // "algerian" and "alger" both mean Algeria.
    if (
      countryQuery &&
      !entry.country.startsWith(countryQuery) &&
      !countryQuery.startsWith(entry.country) &&
      entry.row.country.toLowerCase() !== countryQuery
    ) {
      continue;
    }
    const score = Math.max(scoreName(entry.name, cityQuery), scoreName(entry.alt, cityQuery));
    if (score) hits.push({ row: entry.row, score });
  }
  return hits
    .sort((a, b) => b.score - a.score || b.row.population - a.row.population)
    .slice(0, limit)
    .map((hit) => hit.row);
}

/** Accepts "oran", "oran, algeria" or "oran algeria". */
export function searchCities(query: string, limit = 20): CityResult[] {
  const [head, ...tail] = query.split(/[,،]/);
  const city = normalize(head);
  const country = normalize(tail.join(" "));
  if (city.length < 2) return [];

  let rows = match(city, country, limit);
  if (!rows.length && !country) {
    const words = city.split(" ");
    for (let cut = words.length - 1; cut > 0 && !rows.length; cut--) {
      rows = match(words.slice(0, cut).join(" "), words.slice(cut).join(" "), limit);
    }
  }
  return rows.map(toResult);
}

export function getCityById(id: number): CityResult | null {
  const entry = getIndex().find((e) => e.row.cityId === id);
  return entry ? toResult(entry.row) : null;
}

// Small towns are missing from the local set, so ask Open-Meteo's geocoder
// (GeoNames data, same ids; free tier is for non-commercial use).
interface RemotePlace {
  id: number;
  name: string;
  country_code?: string;
  population?: number;
  latitude: number;
  longitude: number;
  timezone?: string;
}

async function remote<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`https://geocoding-api.open-meteo.com/v1/${path}`, {
      signal: AbortSignal.timeout(2500),
      next: { revalidate: 86400 },
    });
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null; // Offline or slow: local results still work.
  }
}

function fromRemote(p: RemotePlace): CityResult | null {
  const country = p.country_code ? COUNTRIES.get(p.country_code) : undefined;
  if (!country || !p.timezone) return null;
  return {
    id: p.id,
    name: p.name,
    iso2: p.country_code!,
    country,
    population: p.population ?? 0,
    lat: p.latitude,
    lng: p.longitude,
    timezone: p.timezone,
  };
}

/** Local matches, topped up online when none has exactly the typed name. */
export async function searchPlaces(query: string): Promise<CityResult[]> {
  const local = searchCities(query);
  const name = normalize(query.split(/[,،]/)[0]);
  if (name.length < 3 || local.some((c) => normalize(c.name) === name)) return local;

  const data = await remote<{ results?: RemotePlace[] }>(
    `search?count=10&name=${encodeURIComponent(name)}`
  );
  const known = new Set(local.map((c) => c.id));
  const extra = (data?.results ?? [])
    .map(fromRemote)
    .filter((c): c is CityResult => c !== null && !known.has(c.id));
  // Exact names from the geocoder outrank local partial matches.
  const exact = extra.filter((c) => normalize(c.name) === name);
  return [...exact, ...local, ...extra.filter((c) => !exact.includes(c))].slice(0, 20);
}

export async function findCity(id: number): Promise<CityResult | null> {
  if (!Number.isSafeInteger(id) || id <= 0) return null;
  const local = getCityById(id);
  if (local) return local;
  const data = await remote<RemotePlace>(`get?id=${id}`);
  return data ? fromRemote(data) : null;
}
