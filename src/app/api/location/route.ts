import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { detectVisitorCountryFromHeaders } from "@/lib/geolocation";

export async function GET() {
  const headerStore = await headers();
  const result = await detectVisitorCountryFromHeaders(headerStore);
  return NextResponse.json(
    {
      iso2: result.country.iso2,
      slug: result.country.slug,
      name: result.country.name,
      source: result.source,
    },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}
