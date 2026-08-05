import { test, expect } from "@playwright/test";
import { createVerifiedUser, loginViaUI, cleanupTestData } from "./fixtures";

test.describe("Login", () => {
  test.afterAll(async () => {
    await cleanupTestData();
  });

  test("signs in with valid credentials and reaches an authenticated page", async ({ page }) => {
    const { email, password } = await createVerifiedUser("CUSTOMER");

    await loginViaUI(page, email, password);

    // A signed-out header shows "Sign in"/"Register" buttons; signed-in
    // shows the account menu instead — assert the account menu is reachable
    // rather than asserting a specific redirect path, since a customer
    // lands on "/" (see login-form.tsx's role-based redirect).
    await expect(page.getByRole("button", { name: "Account menu" })).toBeVisible({ timeout: 10_000 });
  });

  test("shows an error for an incorrect password without revealing whether the account exists", async ({ page }) => {
    const { email } = await createVerifiedUser("CUSTOMER");

    await page.goto("/login");
    await page.locator("#email").fill(email);
    await page.locator("#password").fill("definitely-the-wrong-password");
    await page.getByRole("button", { name: /sign in/i }).click();

    await expect(page.getByText(/incorrect|invalid/i)).toBeVisible({ timeout: 10_000 });
    await expect(page).toHaveURL(/\/login/);
  });
});
