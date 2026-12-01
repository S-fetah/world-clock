export type TimeOfDayPhase = "day" | "evening" | "night";

export interface PhotoVariant {
  url: string;
  locationName: string;
  photographer?: string;
  photographerUrl?: string;
  objectPosition?: string;
}

export interface CountryRecord {
  slug: string;
  iso2: string;
  name: string;
  capital: string;
  region: string;
  primaryTimezone: string;
  coordinates: {
    lat: number;
    lng: number;
  };
  featured: boolean;
  photos?: Partial<Record<TimeOfDayPhase, PhotoVariant>>;
}
