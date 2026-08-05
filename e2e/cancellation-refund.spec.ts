import { test, expect } from "@playwright/test";
import Stripe from "stripe";
import { prisma } from "@/lib/prisma";
import { createVerifiedUser, loginViaUI, cleanupTestData } from "./fixtures";

/**
 * A real refund requires a real prior successful charge — there's no way
 * to test cancelBooking()'s Stripe refund path meaningfully without one, so
 * this creates an actual Stripe test-mode PaymentIntent (confirmed with the
 * standard always-succeeds test token) to refund against, rather than
 * faking a transactionId that Stripe would reject as unknown. Requires the
 * same STRIPE_SECRET_KEY test-mode key as stripe-checkout.spec.ts.
 */
test.describe("Cancellation and refund", () => {
  test.beforeAll(() => {
    test.skip(
      !process.env.STRIPE_SECRET_KEY?.startsWith("sk_test_"),
      "Requires STRIPE_SECRET_KEY to be a Stripe *test-mode* secret key",
    );
  });

  test.afterAll(async () => {
    await cleanupTestData();
  });

  test("cancelling a paid booking refunds it through Stripe and updates its status", async ({ page }) => {
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: "2026-06-24.dahlia" });
    const { user, email, password } = await createVerifiedUser("CUSTOMER");

    const room = await prisma.room.findFirstOrThrow({
      where: { status: "AVAILABLE", deletedAt: null, property: { status: "APPROVED" } },
      include: { property: { select: { id: true } } },
    });

    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(room.pricePerNight.toNumber() * 100),
      currency: room.currency.toLowerCase(),
      payment_method: "pm_card_visa",
      confirm: true,
      automatic_payment_methods: { enabled: true, allow_redirects: "never" },
    });

    const booking = await prisma.booking.create({
      data: {
        bookingNumber: `E2E-REFUND-${Date.now()}`,
        userId: user.id,
        propertyId: room.property.id,
        roomId: room.id,
        checkInDate: new Date("2029-07-10"),
        checkOutDate: new Date("2029-07-12"),
        totalAmount: room.pricePerNight,
        currency: room.currency,
        status: "CONFIRMED",
      },
    });
    await prisma.payment.create({
      data: {
        bookingId: booking.id,
        userId: user.id,
        amount: room.pricePerNight,
        currency: room.currency,
        provider: "stripe",
        status: "SUCCESS",
        transactionId: paymentIntent.id,
        paidAt: new Date(),
      },
    });

    await loginViaUI(page, email, password);
    await page.goto("/dashboard/bookings");

    // BookingCard renders "Booking #{bookingNumber}" inside the same card
    // as its own "Cancel booking" button (see booking-card.tsx) — scope to
    // that specific card so this can't click another booking's button.
    const card = page.locator("div").filter({ hasText: `Booking #${booking.bookingNumber}` }).first();
    await expect(card).toBeVisible({ timeout: 15_000 });
    await card.getByRole("button", { name: "Cancel booking" }).click();

    await page.getByRole("button", { name: "Yes, cancel" }).click();

    await expect(page.getByText("Booking cancelled")).toBeVisible({ timeout: 15_000 });

    const updatedBooking = await prisma.booking.findUnique({ where: { id: booking.id } });
    const updatedPayment = await prisma.payment.findUnique({ where: { bookingId: booking.id } });
    expect(updatedBooking?.status).toBe("CANCELLED");
    expect(updatedPayment?.status).toBe("REFUNDED");

    const refunds = await stripe.refunds.list({ payment_intent: paymentIntent.id });
    expect(refunds.data.length).toBeGreaterThan(0);
  });
});
