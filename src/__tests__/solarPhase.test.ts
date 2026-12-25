import { getSolarPhase } from "@/lib/solarPhase";

describe("getSolarPhase", () => {
  it("returns 'day' during midday in Tokyo", () => {
    // 12:00 JST = 03:00 UTC
    const phase = getSolarPhase(
      35.6762,
      139.6503,
      "Asia/Tokyo",
      new Date("2026-06-15T03:00:00Z")
    );
    expect(phase).toBe("day");
  });

  it("returns 'night' during late night in Tokyo", () => {
    // 02:00 JST = 17:00 UTC
    const phase = getSolarPhase(
      35.6762,
      139.6503,
      "Asia/Tokyo",
      new Date("2026-06-15T17:00:00Z")
    );
    expect(phase).toBe("night");
  });

  it("follows the sun's height during polar midnight sun", () => {
    const phase = getSolarPhase(
      78.2232,
      15.6267,
      "Arctic/Longyearbyen",
      new Date("2026-06-21T12:00:00Z")
    );
    expect(phase).toBe("day");
  });

  it("follows the sun's height during polar night", () => {
    const phase = getSolarPhase(
      78.2232,
      15.6267,
      "Arctic/Longyearbyen",
      new Date("2026-12-21T23:00:00Z")
    );
    expect(phase).toBe("night");
  });

  it("does not call a dark polar evening 'evening'", () => {
    const phase = getSolarPhase(78.2232, 15.6267, "Arctic/Longyearbyen", new Date("2026-12-25T17:20:00Z"));
    expect(phase).toBe("night");
  });

  it("keeps a far-north summer night out of full daylight", () => {
    // Reykjavik around 01:00 in June: no dusk exists, sun just below the horizon.
    const phase = getSolarPhase(64.15, -21.94, "Atlantic/Reykjavik", new Date("2026-06-21T01:00:00Z"));
    expect(phase).toBe("evening");
  });
});
