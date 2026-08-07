"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/authorization";
import { recordAuditLog } from "@/lib/audit-log";
import { invalidateCache, CACHE_KEYS } from "@/lib/cache";
import {
  experienceSchema,
  experienceAvailabilitySchema,
  type ExperienceInput,
  type ExperienceAvailabilityInput,
} from "@/features/admin/schemas-experiences";

function firstError(error: unknown, fallback: string) {
  if (error && typeof error === "object" && "issues" in error) {
    const issues = (error as { issues: { message: string }[] }).issues;
    return issues[0]?.message ?? fallback;
  }
  return fallback;
}

export async function createExperience(input: ExperienceInput) {
  const session = await requirePermission("MANAGE_EXPERIENCES");
  const parsed = experienceSchema.safeParse(input);
  if (!parsed.success) return { success: false as const, error: firstError(parsed.error, "Invalid input") };

  const existing = await prisma.experience.findUnique({ where: { slug: parsed.data.slug } });
  if (existing) return { success: false as const, error: "That slug is already in use" };

  const experience = await prisma.experience.create({
    data: {
      cityId: parsed.data.cityId,
      title: parsed.data.title,
      slug: parsed.data.slug,
      description: parsed.data.description || null,
      category: parsed.data.category,
      pricePerPerson: parsed.data.pricePerPerson,
      currency: parsed.data.currency,
      durationMinutes: parsed.data.durationMinutes ?? null,
      maxParticipants: parsed.data.maxParticipants,
      image: parsed.data.image || null,
      featured: parsed.data.featured,
      active: parsed.data.active,
    },
  });

  await recordAuditLog({
    actorId: session.user.id,
    action: "CREATE_EXPERIENCE",
    entityType: "Experience",
    entityId: experience.id,
    description: `Created experience "${experience.title}"`,
  });

  revalidatePath("/admin/experiences");
  revalidatePath("/experiences");
  revalidatePath(`/experiences/${experience.slug}`);
  await invalidateCache(CACHE_KEYS.activeExperiences);
  return { success: true as const, id: experience.id };
}

export async function updateExperience(id: string, input: ExperienceInput) {
  const session = await requirePermission("MANAGE_EXPERIENCES");
  const parsed = experienceSchema.safeParse(input);
  if (!parsed.success) return { success: false as const, error: firstError(parsed.error, "Invalid input") };

  const existing = await prisma.experience.findFirst({ where: { slug: parsed.data.slug, NOT: { id } } });
  if (existing) return { success: false as const, error: "That slug is already in use" };

  const experience = await prisma.experience.update({
    where: { id },
    data: {
      cityId: parsed.data.cityId,
      title: parsed.data.title,
      slug: parsed.data.slug,
      description: parsed.data.description || null,
      category: parsed.data.category,
      pricePerPerson: parsed.data.pricePerPerson,
      currency: parsed.data.currency,
      durationMinutes: parsed.data.durationMinutes ?? null,
      maxParticipants: parsed.data.maxParticipants,
      image: parsed.data.image || null,
      featured: parsed.data.featured,
      active: parsed.data.active,
    },
  });

  await recordAuditLog({
    actorId: session.user.id,
    action: "UPDATE_EXPERIENCE",
    entityType: "Experience",
    entityId: experience.id,
    description: `Updated experience "${experience.title}"`,
  });

  revalidatePath("/admin/experiences");
  revalidatePath(`/admin/experiences/${id}`);
  revalidatePath("/experiences");
  revalidatePath(`/experiences/${experience.slug}`);
  await invalidateCache(CACHE_KEYS.activeExperiences);
  return { success: true as const };
}

export async function deleteExperience(id: string) {
  const session = await requirePermission("MANAGE_EXPERIENCES");
  const experience = await prisma.experience.update({
    where: { id },
    data: { deletedAt: new Date() },
  });

  await recordAuditLog({
    actorId: session.user.id,
    action: "DELETE_EXPERIENCE",
    entityType: "Experience",
    entityId: id,
    description: `Removed experience "${experience.title}"`,
  });

  revalidatePath("/admin/experiences");
  revalidatePath("/experiences");
  revalidatePath(`/experiences/${experience.slug}`);
  await invalidateCache(CACHE_KEYS.activeExperiences);
  return { success: true as const };
}

export async function setExperienceAvailability(input: ExperienceAvailabilityInput) {
  const session = await requirePermission("MANAGE_EXPERIENCES");
  const parsed = experienceAvailabilitySchema.safeParse(input);
  if (!parsed.success) return { success: false as const, error: firstError(parsed.error, "Invalid input") };

  const experience = await prisma.experience.findFirst({
    where: { id: parsed.data.experienceId, deletedAt: null },
  });
  if (!experience) return { success: false as const, error: "Experience not found" };

  const start = new Date(parsed.data.startDate);
  const end = new Date(parsed.data.endDate);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start > end) {
    return { success: false as const, error: "Enter a valid date range" };
  }
  const MAX_DAYS = 366;
  const days = Math.round((end.getTime() - start.getTime()) / (24 * 60 * 60 * 1000)) + 1;
  if (days > MAX_DAYS) return { success: false as const, error: `Date range can't exceed ${MAX_DAYS} days` };

  const dates: Date[] = [];
  for (let i = 0; i < days; i++) {
    dates.push(new Date(start.getTime() + i * 24 * 60 * 60 * 1000));
  }

  await prisma.$transaction(
    dates.map((date) =>
      prisma.experienceAvailability.upsert({
        where: {
          experienceId_date_timeSlot: { experienceId: parsed.data.experienceId, date, timeSlot: parsed.data.timeSlot },
        },
        update: { maxParticipants: parsed.data.maxParticipants, isBlocked: parsed.data.isBlocked },
        create: {
          experienceId: parsed.data.experienceId,
          date,
          timeSlot: parsed.data.timeSlot,
          maxParticipants: parsed.data.maxParticipants,
          isBlocked: parsed.data.isBlocked,
        },
      }),
    ),
  );

  await recordAuditLog({
    actorId: session.user.id,
    action: "SET_EXPERIENCE_AVAILABILITY",
    entityType: "Experience",
    entityId: parsed.data.experienceId,
    description: `Set availability for "${experience.title}" (${parsed.data.startDate} to ${parsed.data.endDate}, ${parsed.data.timeSlot})`,
  });

  revalidatePath(`/admin/experiences/${parsed.data.experienceId}`);
  revalidatePath("/experiences");
  revalidatePath(`/experiences/${experience.slug}`);
  return { success: true as const };
}
