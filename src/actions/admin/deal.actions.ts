"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/authorization";
import { recordAuditLog } from "@/lib/audit-log";
import { dealSchema, type DealInput } from "@/features/admin/schemas-content";
import { invalidateCache, CACHE_KEYS } from "@/lib/cache";

function firstError(error: unknown, fallback: string) {
  if (error && typeof error === "object" && "issues" in error) {
    const issues = (error as { issues: { message: string }[] }).issues;
    return issues[0]?.message ?? fallback;
  }
  return fallback;
}

export async function createDeal(input: DealInput) {
  const session = await requirePermission("MANAGE_DEALS");
  const parsed = dealSchema.safeParse(input);
  if (!parsed.success) return { success: false as const, error: firstError(parsed.error, "Invalid input") };

  const existing = await prisma.deal.findUnique({ where: { slug: parsed.data.slug } });
  if (existing) return { success: false as const, error: "That slug is already in use" };

  const deal = await prisma.deal.create({
    data: {
      propertyId: parsed.data.propertyId,
      title: parsed.data.title,
      slug: parsed.data.slug,
      description: parsed.data.description || null,
      image: parsed.data.image || null,
      category: parsed.data.category,
      discountPct: parsed.data.discountPct ?? null,
      startDate: parsed.data.startDate ? new Date(parsed.data.startDate) : null,
      endDate: parsed.data.endDate ? new Date(parsed.data.endDate) : null,
      featured: parsed.data.featured,
      active: parsed.data.active,
    },
  });

  await recordAuditLog({
    actorId: session.user.id,
    action: "CREATE_DEAL",
    entityType: "Deal",
    entityId: deal.id,
    description: `Created deal "${deal.title}"`,
  });

  revalidatePath("/admin/deals");
  revalidatePath("/deals");
  revalidatePath(`/deals/${deal.slug}`);
  revalidatePath("/"); // featured deals drive the homepage's SpecialOffers section
  await Promise.all([
    invalidateCache(`${CACHE_KEYS.activeDeals}:all`),
    invalidateCache(`${CACHE_KEYS.activeDeals}:${deal.category}`),
    invalidateCache(`${CACHE_KEYS.featuredDeals}:3`),
  ]);
  return { success: true as const };
}

export async function updateDeal(id: string, input: DealInput) {
  const session = await requirePermission("MANAGE_DEALS");
  const parsed = dealSchema.safeParse(input);
  if (!parsed.success) return { success: false as const, error: firstError(parsed.error, "Invalid input") };

  const existing = await prisma.deal.findFirst({ where: { slug: parsed.data.slug, NOT: { id } } });
  if (existing) return { success: false as const, error: "That slug is already in use" };

  const deal = await prisma.deal.update({
    where: { id },
    data: {
      propertyId: parsed.data.propertyId,
      title: parsed.data.title,
      slug: parsed.data.slug,
      description: parsed.data.description || null,
      image: parsed.data.image || null,
      category: parsed.data.category,
      discountPct: parsed.data.discountPct ?? null,
      startDate: parsed.data.startDate ? new Date(parsed.data.startDate) : null,
      endDate: parsed.data.endDate ? new Date(parsed.data.endDate) : null,
      featured: parsed.data.featured,
      active: parsed.data.active,
    },
  });

  await recordAuditLog({
    actorId: session.user.id,
    action: "UPDATE_DEAL",
    entityType: "Deal",
    entityId: deal.id,
    description: `Updated deal "${deal.title}"`,
  });

  revalidatePath("/admin/deals");
  revalidatePath("/deals");
  revalidatePath(`/deals/${deal.slug}`);
  revalidatePath("/"); // featured deals drive the homepage's SpecialOffers section
  await Promise.all([
    invalidateCache(`${CACHE_KEYS.activeDeals}:all`),
    invalidateCache(`${CACHE_KEYS.activeDeals}:${deal.category}`),
    invalidateCache(`${CACHE_KEYS.featuredDeals}:3`),
  ]);
  return { success: true as const };
}

export async function deleteDeal(id: string) {
  const session = await requirePermission("MANAGE_DEALS");
  const deal = await prisma.deal.delete({ where: { id } });

  await recordAuditLog({
    actorId: session.user.id,
    action: "DELETE_DEAL",
    entityType: "Deal",
    entityId: id,
    description: `Deleted deal "${deal.title}"`,
  });

  revalidatePath("/admin/deals");
  revalidatePath("/deals");
  revalidatePath(`/deals/${deal.slug}`);
  revalidatePath("/"); // featured deals drive the homepage's SpecialOffers section
  await Promise.all([
    invalidateCache(`${CACHE_KEYS.activeDeals}:all`),
    invalidateCache(`${CACHE_KEYS.activeDeals}:${deal.category}`),
    invalidateCache(`${CACHE_KEYS.featuredDeals}:3`),
  ]);
  return { success: true as const };
}
