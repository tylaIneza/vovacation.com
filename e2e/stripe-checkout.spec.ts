import { test, expect } from "@playwright/test";
import { prisma } from "@/lib/prisma";
import { createVerifiedUser, loginViaUI, cleanupTestData } from "./fixtures";

/**
 * Requires a real Stripe *test-mode* secret key (STRIPE_SECRET_KEY=sk_test_...)
 * configured in the environment running this suite — see the README's
 * testing guide. Skips itself rather than failing when that's not present,
 * since a missing key is an environment-configuration fact, not a bug.
 */
test.describe("Stripe checkout (test mode)", () => {
  test.beforeAll(() => {
    test.skip(
      !process.env.STRIPE_SECRET_KEY?.startsWith("sk_test_"),
      "Requires STRIPE_SECRET_KEY to be a Stripe *test-mode* secret key",
    );
  });

  test.afterAll(async () => {
    await cleanupTestData();
  });

  test("redirects to Stripe Checkout and completing payment with a test card confirms the booking", async ({
    page,
  }) => {
    const { user, email, password } = await createVerifiedUser("CUSTOMER");
    await loginViaUI(page, email, password);

    const room = await prisma.room.findFirstOrThrow({
      where: { status: "AVAILABLE", deletedAt: null, property: { status: "APPROVED" } },
    });

    await page.goto(`/checkout?roomId=${room.id}&checkIn=2026-09-10&checkOut=2026-09-12&adults=1&children=0`);
    await page.locator("#phone").fill("+250780000000");
    await page.locator("#nationality").fill("Rwanda");
    await page.getByRole("button", { name: /pay/i }).click();

    await page.waitForURL(/checkout\.stripe\.com/, { timeout: 20_000 });

    // Stripe's documented always-succeeds test card. Field labels/layout
    // are Stripe's own hosted page, not this app's — kept to the minimum
    // needed to complete a test-mode payment.
    const cardFrame = page.frameLocator('iframe[title="Secure payment input frame"]').first();
    await page.getByLabel(/email/i).first().fill(email).catch(() => {});
    await cardFrame.getByPlaceholder(/card number/i).fill("4242424242424242");
    await cardFrame.getByPlaceholder(/mm.*yy/i).fill("12/34");
    await cardFrame.getByPlaceholder(/cvc/i).fill("123");
    await page.getByTestId("hosted-payment-submit-button").click();

    await page.waitForURL(/\/booking\/confirmation\//, { timeout: 30_000 });
    await expect(page.getByText(/confirmed/i)).toBeVisible({ timeout: 20_000 });

    const booking = await prisma.booking.findFirst({ where: { userId: user.id, roomId: room.id } });
    expect(booking?.status).toBe("CONFIRMED");
  });
});
