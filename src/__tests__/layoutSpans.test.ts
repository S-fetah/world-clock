import { layoutSpans } from "@/components/grid/LandmarkGrid";

it("fills every row of the 12-column collection grid for any count", () => {
  for (let count = 1; count <= 30; count++) {
    let row = 0;
    for (const span of layoutSpans(count)) {
      row += span;
      expect(row).toBeLessThanOrEqual(12);
      if (row === 12) row = 0;
    }
    expect(row).toBe(0);
  }
});
