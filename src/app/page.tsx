import { headers } from "next/headers";
import { FEATURED_COUNTRIES, getCountryByIso2 } from "@/data/all-countries";
import { detectVisitorCountryFromHeaders } from "@/lib/geolocation";
import { resolveCountryPhotoServer } from "@/lib/imageResolver";
import { getSolarPhase } from "@/lib/solarPhase";
import { TopNav } from "@/components/hud/TopNav";
import { SiteFooter } from "@/components/hud/SiteFooter";
import { HeroClock } from "@/components/clock/HeroClock";
import { DaylightMap } from "@/components/world/DaylightMap";
import { ThreeLights } from "@/components/story/ThreeLights";
import { FavoritesRow } from "@/components/grid/FavoritesRow";
import { LandmarkGrid } from "@/components/grid/LandmarkGrid";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const headerStore = await headers();
  const { country: visitorCountry } = await detectVisitorCountryFromHeaders(headerStore);

  const now = new Date();
  const initialPhase = getSolarPhase(
    visitorCountry.coordinates.lat,
    visitorCountry.coordinates.lng,
    visitorCountry.primaryTimezone,
    now
  );
  const heroPhoto = await resolveCountryPhotoServer(visitorCountry, initialPhase);
  const initialTimestamp = now.getTime();
  // The story section shows somewhere other than the hero.
  const storyCountry = getCountryByIso2(visitorCountry.iso2 === "JP" ? "CH" : "JP")!;

  return (
    <div id="top">
      <TopNav />
      <main>
        <HeroClock
          initialCountry={visitorCountry}
          initialPhoto={heroPhoto}
          initialTimestamp={initialTimestamp}
        />
        <DaylightMap initialTimestamp={initialTimestamp} />
        <ThreeLights country={storyCountry} />
        <div id="explore-grid" className="mx-auto max-w-[1600px] px-5 py-24 sm:px-10 sm:py-36">
          <FavoritesRow initialTimestamp={initialTimestamp} />
          <LandmarkGrid countries={FEATURED_COUNTRIES} initialTimestamp={initialTimestamp} />
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
