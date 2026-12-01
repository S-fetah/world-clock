import {
  ALL_COUNTRIES,
  FEATURED_COUNTRIES,
  getCountryByIso2,
  getCountryBySlug,
} from "@/data/all-countries";

describe("Country Dataset", () => {
  it("contains 194 normalized countries with unique slugs and valid timezones", () => {
    expect(ALL_COUNTRIES.length).toBe(194);

    const slugs = new Set(ALL_COUNTRIES.map((c) => c.slug));
    expect(slugs.size).toBe(ALL_COUNTRIES.length);

    for (const c of ALL_COUNTRIES) {
      expect(() =>
        new Intl.DateTimeFormat("en-US", { timeZone: c.primaryTimezone })
      ).not.toThrow();
    }
  });

  it("resolves featured countries with day, evening, and night photos", () => {
    expect(FEATURED_COUNTRIES.length).toBe(28);
    for (const c of FEATURED_COUNTRIES) {
      expect(c.featured).toBe(true);
      expect(c.photos?.day?.url).toMatch(/^https:\/\/images\.unsplash\.com\//);
      expect(c.photos?.evening?.url).toMatch(/^https:\/\/images\.unsplash\.com\//);
      expect(c.photos?.night?.url).toMatch(/^https:\/\/images\.unsplash\.com\//);
    }
  });

  it("looks up countries by slug and iso2", () => {
    expect(getCountryBySlug("japan")?.iso2).toBe("JP");
    expect(getCountryByIso2("DZ")?.slug).toBe("algeria");
    expect(getCountryByIso2("PS")?.slug).toBe("palestine");
    expect(getCountryByIso2("IL")).toBeUndefined();
    expect(getCountryBySlug("israel")).toBeUndefined();
    expect(getCountryBySlug("finland")?.featured).toBe(false);
  });
});
