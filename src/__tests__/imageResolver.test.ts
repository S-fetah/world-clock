import { fetchDynamicCountryPhoto } from "@/lib/imageResolver";

describe("imageResolver custom place lookup", () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it("scores and picks Unsplash results matching the searched place", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        results: [
          {
            premium: false,
            width: 4000,
            height: 2667,
            slug: "generic-tokyo-street",
            alt_description: "generic neon street in Tokyo",
            urls: { raw: "https://images.unsplash.com/photo-1111111111111" },
            user: { name: "Generic User" },
          },
          {
            premium: false,
            width: 4000,
            height: 2667,
            slug: "sensoji-temple-asakusa-tokyo",
            alt_description: "Senso-ji temple in Asakusa at night",
            urls: { raw: "https://images.unsplash.com/photo-1540959733332" },
            user: { name: "Asakusa Photographer", links: { html: "https://unsplash.com/@test" } },
          },
        ],
      }),
    }) as unknown as typeof fetch;

    const result = await fetchDynamicCountryPhoto("Japan", "Tokyo", "night", "asakusa");
    expect(result.variant.locationName).toBe("Asakusa, Japan");
    expect(result.variant.url).toContain("photo-1540959733332");
    expect(result.actualPhase).toBe("night");
    expect(result.needsAtmosphericGrade).toBe(false);
    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining("asakusa%20Japan%20night"),
      expect.any(Object)
    );
  });

  it("falls back to Wikimedia Commons when Unsplash has no place-token match", async () => {
    global.fetch = jest.fn().mockImplementation(async (url: string) => {
      if (url.includes("unsplash.com")) {
        return {
          ok: true,
          json: async () => ({
            results: [
              {
                premium: false,
                width: 4000,
                height: 2667,
                alt_description: "random unrelated mountain",
                urls: { raw: "https://images.unsplash.com/photo-9999999999999" },
              },
            ],
          }),
        };
      }
      if (url.includes("wikipedia.org")) {
        return {
          ok: true,
          json: async () => ({
            query: {
              pages: {
                "123": {
                  index: 1,
                  title: "Senso-ji",
                  original: {
                    source: "https://upload.wikimedia.org/wikipedia/commons/a/ab/Sensoji.jpg",
                    width: 2400,
                    height: 1600,
                  },
                },
              },
            },
          }),
        };
      }
      return { ok: false };
    }) as unknown as typeof fetch;

    const result = await fetchDynamicCountryPhoto("Japan", "Tokyo", "day", "Sensoji");
    expect(result.variant.url).toBe(
      "https://upload.wikimedia.org/wikipedia/commons/a/ab/Sensoji.jpg"
    );
    expect(result.variant.photographer).toBe("Wikimedia Commons");
  });
});
