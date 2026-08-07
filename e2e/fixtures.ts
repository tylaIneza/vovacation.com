import type { Page } from "@playwright/test";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/password";
import { generateReferralCode } from "@/services/referral.service";

/**
 * Every account/booking/property these specs create is prefixed this way,
 * so cleanup (see cleanupTestData below) can find and remove exactly what a
 * test run created — this suite runs against a real shared dev database
 * (see the README's testing guide), not a disposable one, so leaving test
 * data behind or touching real accounts is not acceptable.
 */
export const E2E_PREFIX = "e2e-test-";

export function uniqueEmail(role: string): string {
  return `${E2E_PREFIX}${role}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
}

const TEST_PASSWORD = "E2eTest!Passw0rd";

export async function createVerifiedUser(role: "CUSTOMER" | "HOTEL_OWNER" = "CUSTOMER") {
  const email = uniqueEmail(role.toLowerCase());
  const country = await prisma.country.findFirst({ where: { name: "Rwanda" } });
  if (!country) throw new Error("Seed data missing: expected a 'Rwanda' Country row for e2e fixtures");

  const user = await prisma.user.create({
    data: {
      firstName: "E2E",
      lastName: "Test",
      email,
      passwordHash: await hashPassword(TEST_PASSWORD),
      role,
      countryId: country.id,
      emailVerified: new Date(),
      termsAcceptedAt: new Date(),
      referralCode: generateReferralCode(),
    },
  });

  return { user, email, password: TEST_PASSWORD };
}

export async function loginViaUI(page: Page, email: string, password: string) {
  await page.goto("/login");
  await page.locator("#email").fill(email);
  await page.locator("#password").fill(password);
  await page.getByRole("button", { name: /sign in/i }).click();
  // Generous timeout: in dev mode, Turbopack compiles each route on its
  // first request, and the post-login redirect target (/, /admin, or
  // /partner/dashboard) may not have been visited yet by this test run.
  await page.waitForURL((url) => !url.pathname.startsWith("/login"), { timeout: 30_000 });
}

/** Deletes everything this suite created, by the E2E_PREFIX email marker — run in afterAll, never assume a previous run already cleaned up. */
export async function cleanupTestData() {
  const testUsers = await prisma.user.findMany({
    where: { email: { startsWith: E2E_PREFIX } },
    select: { id: true },
  });
  const userIds = testUsers.map((u) => u.id);
  if (userIds.length === 0) return;

  // Properties owned by test partners cascade-delete their rooms/images via
  // the schema's onDelete: Cascade — bookings/reviews/AdminLog/etc. on the
  // User model do NOT cascade, so clear those first. AdminLog in particular
  // is easy to miss here: every login/logout (loginViaUI in every spec)
  // writes one via recordAuditLog in auth.ts, not just admin actions.
  const properties = await prisma.property.findMany({ where: { ownerId: { in: userIds } }, select: { id: true } });
  const propertyIds = properties.map((p) => p.id);

  await prisma.adminLog.deleteMany({ where: { adminId: { in: userIds } } });
  await prisma.booking.deleteMany({ where: { userId: { in: userIds } } });
  await prisma.experienceBooking.deleteMany({ where: { userId: { in: userIds } } });
  await prisma.review.deleteMany({ where: { userId: { in: userIds } } });
  await prisma.wishlist.deleteMany({ where: { userId: { in: userIds } } });
  if (propertyIds.length > 0) {
    await prisma.property.deleteMany({ where: { id: { in: propertyIds } } });
  }
  await prisma.user.deleteMany({ where: { id: { in: userIds } } });
}
