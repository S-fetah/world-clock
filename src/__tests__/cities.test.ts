/** @jest-environment node */
import { getCityById, searchCities } from "@/lib/cities";

describe("city search", () => {
  it.each([
    ["oran", "Oran", "DZ"],
    ["oran,algerian", "Oran", "DZ"],
    ["oran algeria", "Oran", "DZ"],
    ["Dubai", "Dubai", "AE"],
    ["zurich", "Zürich", "CH"],
    ["new york", "New York City", "US"],
  ])("finds %s", (query, name, iso2) => {
    expect(searchCities(query)[0]).toMatchObject({ name, iso2 });
  });

  it("gives each city its own timezone and can reload it by id", () => {
    const [la] = searchCities("los angeles");
    expect(la.timezone).toBe("America/Los_Angeles");
    expect(getCityById(la.id)?.name).toBe("Los Angeles");
  });
});
