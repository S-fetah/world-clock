import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { findCity } from "@/lib/cities";
import { resolveCountryPhotoServer } from "@/lib/imageResolver";
import { getSolarPhase } from "@/lib/solarPhase";
import { CountryDetailClient } from "@/components/country/CountryDetailClient";
import type { CountryRecord } from "@/types/country";

export const dynamic = "force-dynamic";

interface CityPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: CityPageProps): Promise<Metadata> {
  const city = await findCity(Number((await params).id));
  return city ? { title: `${city.name}, ${city.country} — Horizon` } : {};
}

export default async function CityPage({ params }: CityPageProps) {
  const city = await findCity(Number((await params).id));
  if (!city) notFound();

  // A city is shown as its country, with the city's own clock, sun and photo.
  const place: CountryRecord = {
    slug: `city-${city.id}`,
    iso2: city.iso2,
    name: city.country,
    capital: city.name,
    region: "",
    primaryTimezone: city.timezone,
    coordinates: { lat: city.lat, lng: city.lng },
    featured: false,
  };

  const now = new Date();
  const phase = getSolarPhase(city.lat, city.lng, city.timezone, now);
  const initialPhoto = await resolveCountryPhotoServer(place, phase);

  return (
    <CountryDetailClient
      key={place.slug}
      country={place}
      city={city.name}
      initialPhoto={initialPhoto}
      initialTimestamp={now.getTime()}
    />
  );
}
