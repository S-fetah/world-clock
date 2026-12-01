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

  it("falls back to local time thresholds during polar midnight sun", () => {
    const phase = getSolarPhase(
      78.2232,
      15.6267,
      "Arctic/Longyearbyen",
      new Date("2026-06-21T12:00:00Z")
    );
    expect(phase).toBe("day");
  });

  it("falls back to local time thresholds during polar night", () => {
    const phase = getSolarPhase(
      78.2232,
      15.6267,
      "Arctic/Longyearbyen",
      new Date("2026-12-21T23:00:00Z")
    );
    expect(phase).toBe("night");
  });
});
