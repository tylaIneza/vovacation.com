"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isPropertyWishlisted } from "@/services/wishlist.service";
import { captureEvent } from "@/lib/analytics/posthog-server";

/**
 * Called client-side by WishlistButton on mount rather than computed on the
 * hotel page server-side — that page has no other per-request/session
 * dependency, so keeping this check out of it is what makes the page
 * eligible for ISR (see hotel/[slug]/page.tsx's `revalidate` export).
 */
export async function getWishlistStatus(propertyId: string) {
  const session = await auth();
  if (!session?.user) return { isAuthenticated: false as const, wishlisted: false };
  return { isAuthenticated: true as const, wishlisted: await isPropertyWishlisted(session.user.id, propertyId) };
}

export async function toggleWishlist(propertyId: string) {
  const session = await auth();
  if (!session?.user) return { success: false as const, error: "Sign in required" };

  const userId = session.user.id;
  const existing = await prisma.wishlist.findUnique({
    where: { userId_propertyId: { userId, propertyId } },
  });

  if (existing) {
    await prisma.wishlist.delete({ where: { id: existing.id } });
    revalidatePath("/dashboard/wishlist");
    captureEvent(userId, "wishlist_removed", { propertyId });
    return { success: true as const, wishlisted: false };
  }

  await prisma.wishlist.create({ data: { userId, propertyId } });
  revalidatePath("/dashboard/wishlist");
  captureEvent(userId, "wishlist_added", { propertyId });
  return { success: true as const, wishlisted: true };
}
