import { test, expect } from "@playwright/test";
import { prisma } from "@/lib/prisma";
import { createVerifiedUser, loginViaUI, cleanupTestData } from "./fixtures";

test.describe("Partner property creation", () => {
  test.afterAll(async () => {
    await cleanupTestData();
  });

  test("a hotel owner can create a draft property from the partner dashboard", async ({ page }) => {
    const { email, password } = await createVerifiedUser("HOTEL_OWNER");
    await loginViaUI(page, email, password);

    await page.goto("/partner/dashboard/properties/new");
    await expect(page.locator("#name")).toBeVisible({ timeout: 15_000 });

    const propertyName = `E2E Test Property ${Date.now()}`;
    const slug = `e2e-test-property-${Date.now()}`;

    await page.locator("#name").fill(propertyName);
    await page.locator("#slug").fill(slug);

    // Country is a plain Radix Select; City is a searchable combobox — both
    // scoped under their own "Country"/"City" label to avoid ambiguity with
    // the Property type select, which also renders as a combobox/listbox.
    await page.getByText("Country", { exact: true }).locator("..").getByRole("combobox").click();
    await page.getByRole("option", { name: "Rwanda" }).click();

    await page.getByText("City", { exact: true }).locator("..").getByRole("combobox").click();
    await page.getByRole("option", { name: "Kigali", exact: true }).click();

    await page.getByRole("button", { name: /create property|save/i }).click();

    await expect(page.getByText(/property created/i)).toBeVisible({ timeout: 15_000 });

    const created = await prisma.property.findUnique({ where: { slug } });
    expect(created).not.toBeNull();
    expect(created?.status).toBe("DRAFT");
  });
});
