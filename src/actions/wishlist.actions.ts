"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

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
    return { success: true as const, wishlisted: false };
  }

  await prisma.wishlist.create({ data: { userId, propertyId } });
  revalidatePath("/dashboard/wishlist");
  return { success: true as const, wishlisted: true };
}
