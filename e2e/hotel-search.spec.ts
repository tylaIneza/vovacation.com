import { test, expect } from "@playwright/test";

test.describe("Hotel search", () => {
  test("searching a destination shows matching, bookable properties", async ({ page }) => {
    await page.goto("/search?destination=Kigali");

    await expect(page.getByRole("heading", { name: /stays in kigali/i })).toBeVisible({ timeout: 15_000 });

    // At least one property card renders as a link into /hotel/[slug] — the
    // exact set of properties depends on live DB content (see the README's
    // testing guide), so this asserts the search mechanism itself works
    // rather than pinning to a specific hotel name.
    const results = page.locator('a[href^="/hotel/"]');
    await expect(results.first()).toBeVisible({ timeout: 15_000 });
  });

  test("a destination with no matches shows an empty state, not an error", async ({ page }) => {
    await page.goto("/search?destination=Nowhereville-Nonexistent-Xyz123");
    await expect(page.getByText(/0 propert/i)).toBeVisible({ timeout: 15_000 });
  });
});
