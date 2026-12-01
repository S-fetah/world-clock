import { NextRequest, NextResponse } from "next/server";
import { fetchDynamicCountryPhoto } from "@/lib/imageResolver";
import type { TimeOfDayPhase } from "@/types/country";

const VALID_PHASES = new Set<TimeOfDayPhase>(["day", "evening", "night"]);

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const country = searchParams.get("country")?.trim() ?? "";
  const capital = searchParams.get("capital")?.trim() ?? country;
  const place = searchParams.get("place")?.trim() || undefined;
  const rawPhase = searchParams.get("phase")?.trim() ?? "day";
  const phase: TimeOfDayPhase = VALID_PHASES.has(rawPhase as TimeOfDayPhase)
    ? (rawPhase as TimeOfDayPhase)
    : "day";

  if (!country) {
    return NextResponse.json(
      { error: "Missing required 'country' query parameter." },
      { status: 400 }
    );
  }

  const resolved = await fetchDynamicCountryPhoto(country, capital, phase, place);

  return NextResponse.json(resolved, {
    headers: {
      "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800",
    },
  });
}
