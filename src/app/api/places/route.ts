import { NextRequest, NextResponse } from "next/server";
import { searchPlaces } from "@/lib/cities";

export async function GET(request: NextRequest) {
  const query = (request.nextUrl.searchParams.get("q") ?? "").slice(0, 80);
  return NextResponse.json(
    { results: await searchPlaces(query) },
    { headers: { "Cache-Control": "public, max-age=86400" } }
  );
}
