import { test, expect, type Page } from "@playwright/test";

function attachErrorListeners(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (err) => {
    errors.push(`pageerror: ${err.message}`);
  });
  page.on("console", (msg) => {
    if (msg.type() === "error") {
      errors.push(`console.error: ${msg.text()}`);
    }
  });
  return errors;
}

test.describe("World Clock — Editorial Cinema E2E", () => {
  test("Landing page renders hero & curated grid with zero hydration or runtime errors", async ({
    page,
  }) => {
    const errors = attachErrorListeners(page);

    await page.goto("/", { waitUntil: "networkidle" });

    await expect(page.getByRole("link", { name: "Horizon", exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Curated horizons" })).toBeVisible();
    await expect(page.getByText(/28 Destinations/i)).toBeVisible();

    // Verify region filter pills
    await page.getByRole("tab", { name: "Europe" }).click();
    await expect(page.getByText(/10 Destinations/i)).toBeVisible();
    await page.getByRole("tab", { name: "All" }).click();
    await expect(page.getByText(/28 Destinations/i)).toBeVisible();

    // Verify Light / Dark mode toggle persists across reload
    // The nav hides while reading downward; return to the top to reach it.
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.getByRole("button", { name: /switch to light mode/i }).click();
    await expect(page.locator("html")).toHaveClass(/light/);
    await page.reload({ waitUntil: "networkidle" });
    await expect(page.locator("html")).toHaveClass(/light/);
    await page.getByRole("button", { name: /switch to dark mode/i }).click();
    await expect(page.locator("html")).toHaveClass(/dark/);

    // Verify 12H/24H toggle works and persists across reload
    const formatBtn = page.getByRole("button", {
      name: /toggle 12-hour or 24-hour/i,
    });
    await expect(formatBtn).toHaveText("24H");
    await formatBtn.click();
    await expect(formatBtn).toHaveText("12H");

    await page.reload({ waitUntil: "networkidle" });
    await expect(
      page.getByRole("button", { name: /toggle 12-hour or 24-hour/i })
    ).toHaveText("12H");

    expect(errors).toEqual([]);
  });

  test("Global SearchModal (Cmd/Ctrl+K) searches 195 countries and navigates to non-featured country", async ({
    page,
  }) => {
    const errors = attachErrorListeners(page);

    await page.goto("/", { waitUntil: "networkidle" });

    // Open search via pill button
    await page
      .getByRole("button", { name: /search 195 countries or cities/i })
      .click();

    const input = page.getByPlaceholder(/search a city or country/i);
    await expect(input).toBeVisible();

    // Search for a non-featured country
    await input.fill("Finland");
    const finlandOption = page.getByRole("option", { name: /finland/i }).first();
    await expect(finlandOption).toBeVisible();
    await finlandOption.click();

    await page.waitForURL("**/country/finland");
    await expect(
      page.getByRole("heading", { name: "Finland" })
    ).toBeVisible();

    // Wait briefly to confirm no Maximum update depth / hydration errors
    await page.waitForTimeout(500);
    expect(errors).toEqual([]);
  });

  test("Country detail page supports phase switcher, Zen mode, and Favorites persistence", async ({
    page,
  }) => {
    const errors = attachErrorListeners(page);

    await page.goto("/country/japan", { waitUntil: "networkidle" });

    await expect(page.getByRole("heading", { name: "Japan" })).toBeVisible();
    await expect(page.getByText(/Mount Fuji/i)).toBeVisible();

    // Switch Day / Evening / Night preview without errors
    await page.getByRole("button", { name: "Night" }).click();
    await page.getByRole("button", { name: "Day" }).click();
    await page.getByRole("button", { name: "Auto" }).click();

    // Toggle Zen Mode
    await page.getByRole("button", { name: /enter zen mode/i }).click();
    await expect(page.getByRole("link", { name: /back/i })).toBeHidden();
    await page.getByRole("button", { name: /exit zen mode/i }).click();
    await expect(page.getByRole("link", { name: /back/i })).toBeVisible();

    // Save Japan to Landing
    await page.getByRole("button", { name: /save japan to landing/i }).click();
    await expect(
      page.getByRole("button", { name: /remove japan from saved/i })
    ).toHaveText(/saved/i);

    // Navigate back to Landing and verify Saved Locations section persists
    await page.getByRole("link", { name: /back/i }).click();
    await page.waitForURL("**/");
    await expect(page.getByRole("heading", { name: "Saved locations" })).toBeVisible();

    await page.reload({ waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { name: "Saved locations" })).toBeVisible();

    expect(errors).toEqual([]);
  });

  test("In-country place search updates location photo and resets cleanly to iconic landmark", async ({
    page,
  }) => {
    const errors = attachErrorListeners(page);

    await page.goto("/country/japan", { waitUntil: "networkidle" });
    await expect(page.getByText(/Mount Fuji/i)).toBeVisible();

    const placeInput = page.getByLabel("Search places in Japan");
    await placeInput.fill("Asakusa");
    await placeInput.press("Enter");

    await expect(page.getByText(/Asakusa, Japan/i)).toBeVisible({
      timeout: 15_000,
    });

    // Switch phase while custom place is active
    await page.getByRole("button", { name: "Night" }).click();
    await expect(page.getByText(/Asakusa, Japan/i)).toBeVisible();

    // Reset back to default iconic landmark
    await page.getByRole("button", { name: /reset to iconic landmark/i }).click();
    await expect(page.getByText(/Mount Fuji/i)).toBeVisible();

    expect(errors).toEqual([]);
  });

  test("Search finds a city that is not a capital and opens it", async ({ page }) => {
    const errors = attachErrorListeners(page);

    await page.goto("/", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: /search 195 countries or cities/i }).click();
    await page.getByPlaceholder(/search a city or country/i).fill("oran, algerian");
    await page.getByRole("option", { name: /^oran/i }).first().click();

    await page.waitForURL("**/city/2485926");
    await expect(page.getByRole("heading", { name: "Oran" })).toBeVisible();
    await expect(page.getByText("Oran, Algeria")).toBeVisible();

    expect(errors).toEqual([]);
  });
});
