import { headers } from "next/headers";
import { FEATURED_COUNTRIES } from "@/data/all-countries";
import { detectVisitorCountryFromHeaders } from "@/lib/geolocation";
import { resolveCountryPhotoServer } from "@/lib/imageResolver";
import { getSolarPhase } from "@/lib/solarPhase";
import { TopNav } from "@/components/hud/TopNav";
import { HeroClock } from "@/components/clock/HeroClock";
import { FavoritesRow } from "@/components/grid/FavoritesRow";
import { LandmarkGrid } from "@/components/grid/LandmarkGrid";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const headerStore = await headers();
  const { country: visitorCountry } =
    await detectVisitorCountryFromHeaders(headerStore);

  const now = new Date();
  const initialPhase = getSolarPhase(
    visitorCountry.coordinates.lat,
    visitorCountry.coordinates.lng,
    visitorCountry.primaryTimezone,
    now
  );
  const heroPhoto = await resolveCountryPhotoServer(
    visitorCountry,
    initialPhase
  );
  const initialTimestamp = now.getTime();

  return (
    <div className="min-h-screen bg-[var(--canvas)] text-[var(--ink)] transition-colors duration-300">
      <TopNav />

      <HeroClock
        initialCountry={visitorCountry}
        initialPhoto={heroPhoto}
        initialTimestamp={initialTimestamp}
      />

      <main
        id="explore-grid"
        className="mx-auto max-w-[1440px] px-5 py-16 sm:px-8 sm:py-24"
      >
        <FavoritesRow initialTimestamp={initialTimestamp} />
        <LandmarkGrid
          countries={FEATURED_COUNTRIES}
          initialTimestamp={initialTimestamp}
        />
      </main>
    </div>
  );
}
