import worldCountries from "world-countries";
import { getCountry as getTzCountry } from "countries-and-timezones";
import {
  FEATURED_COUNTRY_PHOTOS,
  FEATURED_ISO2_ORDER,
  FEATURED_ISO2_SET,
} from "./featured-countries";
import type { CountryRecord } from "@/types/country";

const PRIMARY_TIMEZONE_OVERRIDES: Record<string, string> = {
  US: "America/New_York",
  CA: "America/Toronto",
  AU: "Australia/Sydney",
  RU: "Europe/Moscow",
  BR: "America/Sao_Paulo",
  ID: "Asia/Jakarta",
  CN: "Asia/Shanghai",
  ES: "Europe/Madrid",
  PT: "Europe/Lisbon",
  NZ: "Pacific/Auckland",
  MX: "America/Mexico_City",
  AR: "America/Argentina/Buenos_Aires",
  CL: "America/Santiago",
  KZ: "Asia/Almaty",
  CD: "Africa/Kinshasa",
  UA: "Europe/Kyiv",
  MN: "Asia/Ulaanbaatar",
  MY: "Asia/Kuala_Lumpur",
};

function toSlug(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function buildAllCountries(): CountryRecord[] {
  const seenSlugs = new Set<string>();
  const records: CountryRecord[] = [];

  for (const wc of worldCountries) {
    if (wc.cca2 === "IL") {
      continue;
    }
    if (wc.independent !== true && wc.cca2 !== "PS") {
      continue;
    }

    const tzInfo = getTzCountry(wc.cca2);
    const primaryTimezone =
      PRIMARY_TIMEZONE_OVERRIDES[wc.cca2] ??
      tzInfo?.timezones?.[0] ??
      "UTC";

    const baseSlug = toSlug(wc.name.common);
    let slug = baseSlug;
    if (seenSlugs.has(slug)) {
      slug = `${baseSlug}-${wc.cca2.toLowerCase()}`;
    }
    seenSlugs.add(slug);

    const curated = FEATURED_COUNTRY_PHOTOS[wc.cca2];
    const [lat, lng] = wc.latlng;

    records.push({
      slug,
      iso2: wc.cca2,
      name: wc.name.common,
      capital: wc.capital?.[0] ?? wc.name.common,
      region: wc.region || "World",
      primaryTimezone,
      coordinates: {
        lat: lat ?? 0,
        lng: lng ?? 0,
      },
      featured: FEATURED_ISO2_SET.has(wc.cca2),
      ...(curated ? { photos: curated.photos } : {}),
    });
  }

  return records.sort((a, b) => a.name.localeCompare(b.name));
}

export const ALL_COUNTRIES: CountryRecord[] = buildAllCountries();

export const COUNTRY_BY_SLUG: Record<string, CountryRecord> = Object.fromEntries(
  ALL_COUNTRIES.map((c) => [c.slug, c])
);

export const COUNTRY_BY_ISO2: Record<string, CountryRecord> = Object.fromEntries(
  ALL_COUNTRIES.map((c) => [c.iso2.toUpperCase(), c])
);

export const FEATURED_COUNTRIES: CountryRecord[] = FEATURED_ISO2_ORDER.map(
  (iso2) => COUNTRY_BY_ISO2[iso2]
).filter((c): c is CountryRecord => Boolean(c));

export function getCountryBySlug(slug: string): CountryRecord | undefined {
  return COUNTRY_BY_SLUG[slug.toLowerCase()];
}

export function getCountryByIso2(iso2: string): CountryRecord | undefined {
  return COUNTRY_BY_ISO2[iso2.toUpperCase()];
}
