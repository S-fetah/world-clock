import { describeOffset, subsolarPoint, sunHeight } from "@/lib/sun";

describe("sun maths for the daylight map", () => {
  it("puts the sun near the Tropic of Capricorn over Greenwich at December noon", () => {
    const sun = subsolarPoint(new Date("2026-12-21T12:00:00Z"));
    expect(sun.lat).toBeCloseTo(-23.4, 0);
    expect(Math.abs(sun.lng)).toBeLessThan(2);
    expect(sunHeight(0, 0, sun)).toBeGreaterThan(0.8);
    expect(sunHeight(0, 180, sun)).toBeLessThan(-0.8);
  });

  it("describes the offset between two zones", () => {
    const now = new Date("2026-12-25T12:00:00Z");
    expect(describeOffset("Asia/Tokyo", now, "Europe/London")).toBe("9 h ahead of you");
    expect(describeOffset("Asia/Kolkata", now, "Asia/Tokyo")).toBe("3 h 30 min behind you");
    expect(describeOffset("Europe/Paris", now, "Africa/Algiers")).toBe("Same time as you");
  });
});
