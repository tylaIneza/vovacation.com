"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/authorization";
import { destinationSchema, type DestinationInput } from "@/features/admin/schemas-content";

/**
 * getPopularDestinations (destination.service.ts) is cached and tagged
 * "destinations" — this invalidates it for every page that reads it
 * (homepage, /destinations) without needing to enumerate them.
 * /destinations/[slug] itself isn't tag-cached (time-based ISR only), so it
 * still needs its own revalidatePath.
 */
function revalidatePublicDestinationPages() {
  revalidateTag("destinations", "max");
  revalidatePath("/destinations/[slug]", "page");
}

function firstError(error: unknown, fallback: string) {
  if (error && typeof error === "object" && "issues" in error) {
    const issues = (error as { issues: { message: string }[] }).issues;
    return issues[0]?.message ?? fallback;
  }
  return fallback;
}

export async function createDestination(input: DestinationInput) {
  await requirePermission("MANAGE_DESTINATIONS");
  const parsed = destinationSchema.safeParse(input);
  if (!parsed.success) return { success: false as const, error: firstError(parsed.error, "Invalid input") };

  const existing = await prisma.destination.findUnique({ where: { slug: parsed.data.slug } });
  if (existing) return { success: false as const, error: "That slug is already in use" };

  await prisma.destination.create({
    data: {
      cityId: parsed.data.cityId,
      title: parsed.data.title,
      slug: parsed.data.slug,
      description: parsed.data.description || null,
      image: parsed.data.image || null,
      featured: parsed.data.featured,
    },
  });

  revalidatePath("/admin/destinations");
  revalidatePublicDestinationPages();
  return { success: true as const };
}

export async function updateDestination(id: string, input: DestinationInput) {
  await requirePermission("MANAGE_DESTINATIONS");
  const parsed = destinationSchema.safeParse(input);
  if (!parsed.success) return { success: false as const, error: firstError(parsed.error, "Invalid input") };

  const existing = await prisma.destination.findFirst({ where: { slug: parsed.data.slug, NOT: { id } } });
  if (existing) return { success: false as const, error: "That slug is already in use" };

  await prisma.destination.update({
    where: { id },
    data: {
      cityId: parsed.data.cityId,
      title: parsed.data.title,
      slug: parsed.data.slug,
      description: parsed.data.description || null,
      image: parsed.data.image || null,
      featured: parsed.data.featured,
    },
  });

  revalidatePath("/admin/destinations");
  revalidatePublicDestinationPages();
  return { success: true as const };
}

export async function deleteDestination(id: string) {
  await requirePermission("MANAGE_DESTINATIONS");
  await prisma.destination.delete({ where: { id } });
  revalidatePath("/admin/destinations");
  revalidatePublicDestinationPages();
  return { success: true as const };
}
