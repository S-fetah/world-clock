import { render, screen, fireEvent } from "@testing-library/react";
import { FavoriteButton } from "@/components/hud/FavoriteButton";

describe("FavoriteButton & localStorage persistence", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("toggles favorite state and persists to localStorage", () => {
    render(<FavoriteButton slug="japan" countryName="Japan" variant="pill" />);

    const btn = screen.getByRole("button", { name: /save japan/i });
    expect(btn).toHaveTextContent("Save to Landing");

    fireEvent.click(btn);
    expect(btn).toHaveTextContent("Saved");
    expect(JSON.parse(window.localStorage.getItem("horizon_favorites_v1") || "[]")).toEqual([
      "japan",
    ]);

    fireEvent.click(btn);
    expect(btn).toHaveTextContent("Save to Landing");
    expect(JSON.parse(window.localStorage.getItem("horizon_favorites_v1") || "[]")).toEqual([]);
  });
});
