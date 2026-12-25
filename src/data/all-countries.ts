import countries from "./countries.json";
import {
  FEATURED_COUNTRY_PHOTOS,
  FEATURED_ISO2_ORDER,
  FEATURED_ISO2_SET,
} from "./featured-countries";
import type { CountryRecord } from "@/types/country";

// countries.json comes from scripts/build-countries.mjs; photos are joined here.
export const ALL_COUNTRIES: CountryRecord[] = countries.map((c) => {
  const curated = FEATURED_COUNTRY_PHOTOS[c.iso2];
  return {
    ...c,
    featured: FEATURED_ISO2_SET.has(c.iso2),
    ...(curated ? { photos: curated.photos } : {}),
  };
});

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
