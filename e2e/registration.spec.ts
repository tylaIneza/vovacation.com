import { test, expect } from "@playwright/test";
import { cleanupTestData, uniqueEmail } from "./fixtures";

test.describe("Registration", () => {
  test.afterAll(async () => {
    await cleanupTestData();
  });

  test("creates a new account through the real registration form", async ({ page }) => {
    const email = uniqueEmail("register-ui");

    await page.goto("/register");

    await page.locator("#firstName").fill("Playwright");
    await page.locator("#lastName").fill("Tester");
    await page.locator("#email").fill(email);
    await page.locator("#password").fill("SecurePassw0rd!");
    await page.locator("#confirmPassword").fill("SecurePassw0rd!");

    await page.getByRole("combobox").first().click();
    await page.getByRole("option", { name: "Rwanda" }).click();

    await page.getByLabel(/Terms of Service/i).click();
    await page.getByLabel(/Privacy Policy/i).click();

    await page.getByRole("button", { name: /create account/i }).click();

    // register-form.tsx swaps to a "Check your email" confirmation panel on
    // success rather than redirecting — email verification itself can't be
    // driven here since there's no real inbox to read the link from.
    await expect(page.getByText(/check your email/i)).toBeVisible({ timeout: 15_000 });
  });

  test("rejects a second registration with an email that's already in use", async ({ page }) => {
    const email = uniqueEmail("register-dup");

    async function fillAndSubmit() {
      await page.goto("/register");
      await page.locator("#firstName").fill("Playwright");
      await page.locator("#lastName").fill("Tester");
      await page.locator("#email").fill(email);
      await page.locator("#password").fill("SecurePassw0rd!");
      await page.locator("#confirmPassword").fill("SecurePassw0rd!");
      await page.getByRole("combobox").first().click();
      await page.getByRole("option", { name: "Rwanda" }).click();
      await page.getByLabel(/Terms of Service/i).click();
      await page.getByLabel(/Privacy Policy/i).click();
      await page.getByRole("button", { name: /create account/i }).click();
    }

    await fillAndSubmit();
    await expect(page.getByText(/check your email/i)).toBeVisible({ timeout: 15_000 });

    await fillAndSubmit();
    await expect(page.getByText(/already exists/i)).toBeVisible({ timeout: 15_000 });
  });
});
