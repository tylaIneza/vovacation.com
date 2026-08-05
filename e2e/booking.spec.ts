import { test, expect } from "@playwright/test";
import { prisma } from "@/lib/prisma";
import { createVerifiedUser, loginViaUI, cleanupTestData } from "./fixtures";

/**
 * Exercises checkout end to end against a real room with real seeded
 * availability (see the README's testing guide for how to point this at a
 * different fixture room). Deliberately does not require Stripe to be
 * configured — createBooking() writes the Booking/Payment rows in a
 * transaction *before* it ever calls Stripe (see booking.actions.ts), so a
 * booking landing in the dashboard as PENDING is a valid, meaningful
 * assertion whether or not Stripe redirect succeeds. The dedicated
 * stripe-checkout.spec.ts covers the payment redirect itself.
 */
test.describe("Booking", () => {
  test.afterAll(async () => {
    await cleanupTestData();
  });

  test("completes checkout for an available room and shows a price breakdown", async ({ page }) => {
    const { user, email, password } = await createVerifiedUser("CUSTOMER");
    await loginViaUI(page, email, password);

    const room = await prisma.room.findFirstOrThrow({
      where: { status: "AVAILABLE", deletedAt: null, property: { status: "APPROVED" } },
      include: { property: { select: { slug: true } } },
    });

    await page.goto(
      `/checkout?roomId=${room.id}&checkIn=2026-08-10&checkOut=2026-08-12&adults=2&children=0`,
    );

    await expect(page.getByRole("heading", { name: /complete your booking/i })).toBeVisible({ timeout: 15_000 });

    // Price transparency: subtotal, taxes, service fee, cleaning fee, and
    // total must all be visible before any redirect to Stripe.
    await expect(page.getByText("Taxes")).toBeVisible();
    await expect(page.getByText("Service fee")).toBeVisible();
    await expect(page.getByText("Cleaning fee")).toBeVisible();
    await expect(page.getByText("Total")).toBeVisible();

    await page.locator("#phone").fill("+250780000000");
    await page.locator("#nationality").fill("Rwanda");

    await page.getByRole("button", { name: /pay/i }).click();

    // Either Stripe is configured and the browser is redirected off-site,
    // or it isn't and a graceful error is surfaced — both are acceptable
    // outcomes here (see the module doc comment above); what matters is
    // that the booking row itself was created.
    await page.waitForTimeout(3_000);

    const booking = await prisma.booking.findFirst({ where: { userId: user.id, roomId: room.id } });
    expect(booking).not.toBeNull();
    expect(booking?.status).toBe("PENDING");
  });

  test("rejects checkout once a single-unit room is already booked for those dates", async ({ page }) => {
    // Booking availability is governed by Room.quantity vs. a live count of
    // overlapping Booking rows (see getRoomAvailability in
    // booking.service.ts) — not by whether a RoomAvailability row exists,
    // which only gates public search visibility. So "sold out" has to be
    // simulated by actually occupying the room's only unit first.
    const owner = await createVerifiedUser("CUSTOMER");
    const guest = await createVerifiedUser("CUSTOMER");

    const room = await prisma.room.findFirstOrThrow({
      where: { status: "AVAILABLE", deletedAt: null, quantity: 1, property: { status: "APPROVED" } },
      include: { property: { select: { id: true } } },
    });

    const checkInDate = new Date("2029-06-10");
    const checkOutDate = new Date("2029-06-12");
    await prisma.booking.create({
      data: {
        bookingNumber: `E2E-${Date.now()}`,
        userId: owner.user.id,
        propertyId: room.property.id,
        roomId: room.id,
        checkInDate,
        checkOutDate,
        totalAmount: room.pricePerNight,
        currency: room.currency,
        status: "CONFIRMED",
      },
    });

    await loginViaUI(page, guest.email, guest.password);
    await page.goto(`/checkout?roomId=${room.id}&checkIn=2029-06-10&checkOut=2029-06-12&adults=1&children=0`);
    await page.locator("#phone").fill("+250780000000");
    await page.locator("#nationality").fill("Rwanda");
    await page.getByRole("button", { name: /pay/i }).click();

    await expect(page.getByText(/no longer available|fully booked/i)).toBeVisible({ timeout: 10_000 });
  });
});
