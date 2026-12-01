import {
  detectVisitorCountryFromHeaders,
  findNearestCountry,
} from "@/lib/geolocation";

describe("Geolocation Helpers", () => {
  it("detects country from x-vercel-ip-country header", async () => {
    const headers = new Headers({ "x-vercel-ip-country": "JP" });
    const res = await detectVisitorCountryFromHeaders(headers);
    expect(res.country.slug).toBe("japan");
    expect(res.source).toBe("edge-header");
  });

  it("detects country from cf-ipcountry header", async () => {
    const headers = new Headers({ "cf-ipcountry": "FR" });
    const res = await detectVisitorCountryFromHeaders(headers);
    expect(res.country.slug).toBe("france");
    expect(res.source).toBe("edge-header");
  });

  it("finds nearest country by Haversine coordinates", () => {
    // Central France coordinates -> France
    const nearestFrance = findNearestCountry(46.5, 2.5);
    expect(nearestFrance.iso2).toBe("FR");

    // Tokyo coordinates -> Japan
    const nearestTokyo = findNearestCountry(35.6762, 139.6503);
    expect(nearestTokyo.iso2).toBe("JP");
  });
});
