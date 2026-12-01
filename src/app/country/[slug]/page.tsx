import { notFound } from "next/navigation";
import { getCountryBySlug } from "@/data/all-countries";
import { resolveCountryPhotoServer } from "@/lib/imageResolver";
import { getSolarPhase } from "@/lib/solarPhase";
import { CountryDetailClient } from "@/components/country/CountryDetailClient";

export const dynamic = "force-dynamic";

interface CountryPageProps {
  params: Promise<{ slug: string }>;
}

export default async function CountryPage({ params }: CountryPageProps) {
  const { slug } = await params;
  const country = getCountryBySlug(slug);

  if (!country) {
    notFound();
  }

  const now = new Date();
  const phase = getSolarPhase(
    country.coordinates.lat,
    country.coordinates.lng,
    country.primaryTimezone,
    now
  );
  const initialPhoto = await resolveCountryPhotoServer(country, phase);

  return (
    <CountryDetailClient
      country={country}
      initialPhoto={initialPhoto}
      initialTimestamp={now.getTime()}
    />
  );
}
