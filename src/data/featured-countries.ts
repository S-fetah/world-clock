import curatedPhotosRaw from "./curated-photos.json";
import type { PhotoVariant, TimeOfDayPhase } from "@/types/country";

export interface CuratedCountryEntry {
  locationName: string;
  photos: Partial<Record<TimeOfDayPhase, PhotoVariant>>;
}

export const FEATURED_COUNTRY_PHOTOS = curatedPhotosRaw as Record<
  string,
  CuratedCountryEntry
>;

export const FEATURED_ISO2_ORDER = Object.keys(FEATURED_COUNTRY_PHOTOS);
export const FEATURED_ISO2_SET = new Set<string>(FEATURED_ISO2_ORDER);
