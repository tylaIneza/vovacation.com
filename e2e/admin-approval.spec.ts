import { test, expect } from "@playwright/test";
import { prisma } from "@/lib/prisma";
import { createVerifiedUser, loginViaUI, cleanupTestData } from "./fixtures";

const ADMIN_EMAIL = "admin@vovacation.com";
const ADMIN_PASSWORD = "Admin123!"; // seeded demo Super Admin — see prisma/seed.ts and README.md

test.describe("Admin property approval", () => {
  test.afterAll(async () => {
    await cleanupTestData();
  });

  test("a Super Admin can approve a partner-submitted property", async ({ page }) => {
    const { user: owner } = await createVerifiedUser("HOTEL_OWNER");
    const country = await prisma.country.findFirstOrThrow({ where: { name: "Rwanda" } });
    const city = await prisma.city.findFirstOrThrow({ where: { countryId: country.id, name: "Kigali" } });

    const property = await prisma.property.create({
      data: {
        ownerId: owner.id,
        name: `E2E Submitted Property ${Date.now()}`,
        slug: `e2e-submitted-property-${Date.now()}`,
        propertyType: "HOTEL",
        countryId: country.id,
        cityId: city.id,
        status: "SUBMITTED",
        submittedAt: new Date(),
      },
    });

    await loginViaUI(page, ADMIN_EMAIL, ADMIN_PASSWORD);

    await page.goto(`/admin/properties/${property.id}/review`);
    await expect(page.getByRole("button", { name: /approve property/i })).toBeVisible({ timeout: 15_000 });

    await page.getByRole("button", { name: /approve property/i }).click();
    await page.getByRole("button", { name: "Approve", exact: true }).click();

    await expect(page.getByText(/property approved/i)).toBeVisible({ timeout: 15_000 });

    const updated = await prisma.property.findUnique({ where: { id: property.id } });
    expect(updated?.status).toBe("APPROVED");
  });
});
