"use server";

import { revalidatePath } from "next/cache";
import type { CancellationPolicyTier } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { cloudinary } from "@/lib/cloudinary";
import { requireHotelOwner, assertOwnsProperty, ForbiddenError } from "@/lib/authorization";
import { recordAuditLog } from "@/lib/audit-log";
import { EmailService } from "@/lib/email/email-service";
import { logger } from "@/lib/logger";
import { validateImageBuffer } from "@/lib/image-validation";
import { propertySchema, roomSchema, type PropertyInput, type RoomInput } from "@/features/admin/schemas";

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

function firstError(error: unknown, fallback: string) {
  if (error && typeof error === "object" && "issues" in error) {
    const issues = (error as { issues: { message: string }[] }).issues;
    return issues[0]?.message ?? fallback;
  }
  return fallback;
}

const EDIT_LOCK_ERROR =
  "This property is awaiting Super Admin review and can't be edited until the review is complete.";

async function requireOwnedProperty(propertyId: string) {
  const session = await requireHotelOwner();
  const isAdmin = session.user.role === "ADMIN" || session.user.role === "SUPER_ADMIN";
  await assertOwnsProperty(session.user.id, propertyId, isAdmin);
  return session;
}

/**
 * A propertyId passed alongside a roomId/imageId only proves the caller owns
 * *that* property — it says nothing about which property the roomId/imageId
 * actually belongs to. Every action that takes both must check this, or an
 * owner of any one property could mutate another owner's room/image by ID.
 */
async function assertRoomBelongsToProperty(roomId: string, propertyId: string) {
  const room = await prisma.room.findUnique({ where: { id: roomId }, select: { propertyId: true } });
  if (!room || room.propertyId !== propertyId) {
    throw new ForbiddenError("This room doesn't belong to that property");
  }
}

async function assertImageBelongsToProperty(imageId: string, propertyId: string) {
  const image = await prisma.propertyImage.findUnique({ where: { id: imageId }, select: { propertyId: true } });
  if (!image || image.propertyId !== propertyId) {
    throw new ForbiddenError("This image doesn't belong to that property");
  }
}

async function assertRoomImageBelongsToProperty(imageId: string, propertyId: string) {
  const image = await prisma.roomImage.findUnique({
    where: { id: imageId },
    select: { room: { select: { propertyId: true } } },
  });
  if (!image || image.room.propertyId !== propertyId) {
    throw new ForbiddenError("This image doesn't belong to that property");
  }
}

/**
 * The public /hotel/[slug] page is ISR'd (revalidate: 300) — see
 * revalidatePropertyPublicPage in admin/property.actions.ts for the same
 * helper's full rationale. A no-op for a property that isn't APPROVED yet
 * (DRAFT/SUBMITTED/REJECTED), which is fine — nothing is cached for it.
 */
async function revalidatePropertyPublicPage(propertyId: string) {
  const property = await prisma.property.findUnique({ where: { id: propertyId }, select: { slug: true } });
  if (property) revalidatePath(`/hotel/${property.slug}`);
}

/**
 * Ownership check plus an edit lock, for every mutating partner action:
 * once a property is SUBMITTED, nothing about it may change until a
 * reviewer decides — otherwise what the admin is looking at could silently
 * drift from what the owner actually submitted. Unlike auth/ownership
 * failures (which throw — they shouldn't happen via normal UI), the lock is
 * a normal, expected outcome, so it's returned as a checkable result the
 * same shape every action already returns on failure.
 */
async function requireEditableProperty(
  propertyId: string,
): Promise<{ success: true; session: Awaited<ReturnType<typeof requireHotelOwner>> } | { success: false; error: string }> {
  const session = await requireOwnedProperty(propertyId);
  const isAdmin = session.user.role === "ADMIN" || session.user.role === "SUPER_ADMIN";

  if (!isAdmin) {
    const property = await prisma.property.findUnique({ where: { id: propertyId }, select: { status: true } });
    if (property?.status === "SUBMITTED" || property?.status === "PENDING") {
      return { success: false, error: EDIT_LOCK_ERROR };
    }
  }

  return { success: true, session };
}

export async function createDraftProperty(input: PropertyInput) {
  const session = await requireHotelOwner();
  const parsed = propertySchema.safeParse(input);
  if (!parsed.success) return { success: false as const, error: firstError(parsed.error, "Invalid input") };

  const existing = await prisma.property.findUnique({ where: { slug: parsed.data.slug } });
  if (existing) return { success: false as const, error: "That slug is already in use" };

  const property = await prisma.property.create({
    data: {
      ownerId: session.user.id,
      name: parsed.data.name,
      slug: parsed.data.slug,
      description: parsed.data.description || null,
      propertyType: parsed.data.propertyType,
      countryId: parsed.data.countryId,
      cityId: parsed.data.cityId,
      address: parsed.data.address || null,
      latitude: parsed.data.latitude,
      longitude: parsed.data.longitude,
      starRating: parsed.data.starRating,
      phone: parsed.data.phone || null,
      email: parsed.data.email || null,
      status: "DRAFT",
    },
  });

  revalidatePath("/partner/dashboard/properties");
  return { success: true as const, propertyId: property.id };
}

export async function updateMyProperty(propertyId: string, input: PropertyInput) {
  const check = await requireEditableProperty(propertyId);
  if (!check.success) return check;
  const parsed = propertySchema.safeParse(input);
  if (!parsed.success) return { success: false as const, error: firstError(parsed.error, "Invalid input") };

  const existing = await prisma.property.findFirst({
    where: { slug: parsed.data.slug, NOT: { id: propertyId } },
  });
  if (existing) return { success: false as const, error: "That slug is already in use" };

  await prisma.property.update({
    where: { id: propertyId },
    data: {
      name: parsed.data.name,
      slug: parsed.data.slug,
      description: parsed.data.description || null,
      propertyType: parsed.data.propertyType,
      countryId: parsed.data.countryId,
      cityId: parsed.data.cityId,
      address: parsed.data.address || null,
      latitude: parsed.data.latitude,
      longitude: parsed.data.longitude,
      starRating: parsed.data.starRating,
      phone: parsed.data.phone || null,
      email: parsed.data.email || null,
    },
  });

  revalidatePath(`/partner/dashboard/properties/${propertyId}`);
  revalidatePath(`/hotel/${parsed.data.slug}`);
  return { success: true as const };
}

export async function updateMyPropertyPolicies(
  propertyId: string,
  input: {
    checkInTime?: string;
    checkOutTime?: string;
    cancellationTier?: CancellationPolicyTier;
    cancellationPolicy?: string;
    paymentPolicy?: string;
  },
) {
  const check = await requireEditableProperty(propertyId);
  if (!check.success) return check;
  await prisma.property.update({
    where: { id: propertyId },
    data: {
      checkInTime: input.checkInTime || null,
      checkOutTime: input.checkOutTime || null,
      ...(input.cancellationTier ? { cancellationTier: input.cancellationTier } : {}),
      cancellationPolicy: input.cancellationPolicy || null,
      paymentPolicy: input.paymentPolicy || null,
    },
  });
  revalidatePath(`/partner/dashboard/properties/${propertyId}`);
  await revalidatePropertyPublicPage(propertyId);
  return { success: true as const };
}

/**
 * Submits a DRAFT/CHANGES_REQUESTED/REJECTED property for Super Admin
 * review. Requires the minimum real inventory the spec calls for — a
 * property can't become publicly bookable just because an account exists.
 */
export async function submitMyPropertyForReview(propertyId: string) {
  const check = await requireEditableProperty(propertyId);
  if (!check.success) return check;
  const session = check.session;

  const property = await prisma.property.findUnique({
    where: { id: propertyId },
    include: { images: true, amenities: true, rooms: { where: { deletedAt: null }, include: { availability: true } } },
  });
  if (!property) return { success: false as const, error: "Property not found" };

  const missing: string[] = [];
  if (!property.address) missing.push("an address");
  if (property.images.length === 0) missing.push("at least one photo");
  if (property.amenities.length === 0) missing.push("at least one amenity");
  if (property.rooms.length === 0) missing.push("at least one room");
  if (!property.rooms.some((r) => r.availability.length > 0)) missing.push("availability for at least one room");

  if (missing.length > 0) {
    return { success: false as const, error: `Before submitting, add: ${missing.join(", ")}` };
  }

  await prisma.property.update({
    where: { id: propertyId },
    data: { status: "SUBMITTED", submittedAt: new Date(), rejectionReason: null },
  });

  await recordAuditLog({
    actorId: session.user.id,
    action: "PROPERTY_SUBMITTED_FOR_REVIEW",
    entityType: "Property",
    entityId: propertyId,
    description: `Submitted "${property.name}" for review`,
  });

  const superAdmins = await prisma.user.findMany({
    where: { role: "SUPER_ADMIN", deletedAt: null },
    select: { id: true, email: true },
  });
  const notificationMessage = `${session.user.name ?? "A partner"} submitted "${property.name}" for review.`;
  await prisma.notification.createMany({
    data: superAdmins.map((admin) => ({
      userId: admin.id,
      title: "New property submitted for review",
      message: notificationMessage,
    })),
  });

  logger.info("admin.property_submitted", { propertyId, ownerId: session.user.id });

  const reviewUrl = `${process.env.NEXTAUTH_URL ?? "http://localhost:3000"}/admin/properties/${propertyId}`;
  await Promise.all(
    superAdmins.map((admin) =>
      EmailService.sendAdminNotification(admin.email, {
        title: "New property submitted for review",
        message: notificationMessage,
        actionUrl: reviewUrl,
        actionLabel: "Review property",
      }),
    ),
  );

  revalidatePath(`/partner/dashboard/properties/${propertyId}`);
  revalidatePath("/admin/properties");
  // A previously-APPROVED property being resubmitted (e.g. after edits)
  // stops matching getPropertyBySlug's status filter the moment it becomes
  // SUBMITTED — without this, guests could see a stale "live" page for up
  // to the 5-minute ISR window instead of it correctly disappearing.
  revalidatePath(`/hotel/${property.slug}`);
  return { success: true as const };
}

export async function createMyRoom(propertyId: string, input: RoomInput) {
  const check = await requireEditableProperty(propertyId);
  if (!check.success) return check;
  const parsed = roomSchema.safeParse(input);
  if (!parsed.success) return { success: false as const, error: firstError(parsed.error, "Invalid input") };

  await prisma.room.create({ data: { propertyId, ...parsed.data } });
  revalidatePath(`/partner/dashboard/properties/${propertyId}`);
  await revalidatePropertyPublicPage(propertyId);
  return { success: true as const };
}

export async function updateMyRoom(roomId: string, propertyId: string, input: RoomInput) {
  const check = await requireEditableProperty(propertyId);
  if (!check.success) return check;
  await assertRoomBelongsToProperty(roomId, propertyId);
  const parsed = roomSchema.safeParse(input);
  if (!parsed.success) return { success: false as const, error: firstError(parsed.error, "Invalid input") };

  await prisma.room.update({ where: { id: roomId }, data: parsed.data });
  revalidatePath(`/partner/dashboard/properties/${propertyId}`);
  await revalidatePropertyPublicPage(propertyId);
  return { success: true as const };
}

export async function deleteMyRoom(roomId: string, propertyId: string) {
  const check = await requireEditableProperty(propertyId);
  if (!check.success) return check;
  await assertRoomBelongsToProperty(roomId, propertyId);
  await prisma.room.update({ where: { id: roomId }, data: { deletedAt: new Date() } });
  revalidatePath(`/partner/dashboard/properties/${propertyId}`);
  await revalidatePropertyPublicPage(propertyId);
  return { success: true as const };
}

export async function setMyRoomAvailability(
  roomId: string,
  propertyId: string,
  input: { startDate: string; endDate: string; totalUnits: number; isBlocked: boolean },
) {
  const check = await requireEditableProperty(propertyId);
  if (!check.success) return check;
  await assertRoomBelongsToProperty(roomId, propertyId);

  const start = new Date(input.startDate);
  const end = new Date(input.endDate);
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
      prisma.roomAvailability.upsert({
        where: { roomId_date: { roomId, date } },
        update: { totalUnits: input.totalUnits, isBlocked: input.isBlocked },
        create: { roomId, date, totalUnits: input.totalUnits, isBlocked: input.isBlocked },
      }),
    ),
  );

  revalidatePath(`/partner/dashboard/properties/${propertyId}`);
  return { success: true as const };
}

export async function uploadMyPropertyImage(propertyId: string, formData: FormData) {
  const check = await requireEditableProperty(propertyId);
  if (!check.success) return check;

  if (!process.env.CLOUDINARY_CLOUD_NAME) {
    return { success: false as const, error: "Image uploads aren't configured yet" };
  }

  const file = formData.get("file");
  if (!(file instanceof File)) return { success: false as const, error: "No file provided" };
  if (!file.type.startsWith("image/")) return { success: false as const, error: "Please upload an image file" };
  if (file.size > MAX_IMAGE_BYTES) return { success: false as const, error: "Image must be under 8MB" };

  const buffer = Buffer.from(await file.arrayBuffer());

  const validation = await validateImageBuffer(buffer);
  if (!validation.valid) return { success: false as const, error: validation.error };

  const dataUri = `data:${file.type};base64,${buffer.toString("base64")}`;

  try {
    const result = await cloudinary.uploader.upload(dataUri, {
      folder: `vovacation/properties/${propertyId}`,
    });

    const existingCount = await prisma.propertyImage.count({ where: { propertyId } });
    await prisma.propertyImage.create({
      data: {
        propertyId,
        url: result.secure_url,
        order: existingCount,
        isCover: existingCount === 0,
      },
    });

    revalidatePath(`/partner/dashboard/properties/${propertyId}`);
    await revalidatePropertyPublicPage(propertyId);
    return { success: true as const };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Upload failed";
    return { success: false as const, error: message };
  }
}

export async function deleteMyPropertyImage(imageId: string, propertyId: string) {
  const check = await requireEditableProperty(propertyId);
  if (!check.success) return check;
  await assertImageBelongsToProperty(imageId, propertyId);
  await prisma.propertyImage.delete({ where: { id: imageId } });
  revalidatePath(`/partner/dashboard/properties/${propertyId}`);
  await revalidatePropertyPublicPage(propertyId);
  return { success: true as const };
}

export async function setMyCoverImage(imageId: string, propertyId: string) {
  const check = await requireEditableProperty(propertyId);
  if (!check.success) return check;
  await assertImageBelongsToProperty(imageId, propertyId);
  await prisma.$transaction([
    prisma.propertyImage.updateMany({ where: { propertyId }, data: { isCover: false } }),
    prisma.propertyImage.update({ where: { id: imageId }, data: { isCover: true } }),
  ]);
  revalidatePath(`/partner/dashboard/properties/${propertyId}`);
  await revalidatePropertyPublicPage(propertyId);
  return { success: true as const };
}

export async function uploadMyRoomImage(roomId: string, propertyId: string, formData: FormData) {
  const check = await requireEditableProperty(propertyId);
  if (!check.success) return check;
  await assertRoomBelongsToProperty(roomId, propertyId);

  if (!process.env.CLOUDINARY_CLOUD_NAME) {
    return { success: false as const, error: "Image uploads aren't configured yet" };
  }

  const file = formData.get("file");
  if (!(file instanceof File)) return { success: false as const, error: "No file provided" };
  if (!file.type.startsWith("image/")) return { success: false as const, error: "Please upload an image file" };
  if (file.size > MAX_IMAGE_BYTES) return { success: false as const, error: "Image must be under 8MB" };

  const buffer = Buffer.from(await file.arrayBuffer());

  const validation = await validateImageBuffer(buffer);
  if (!validation.valid) return { success: false as const, error: validation.error };

  const dataUri = `data:${file.type};base64,${buffer.toString("base64")}`;

  try {
    const result = await cloudinary.uploader.upload(dataUri, {
      folder: `vovacation/properties/${propertyId}/rooms/${roomId}`,
    });

    const existingCount = await prisma.roomImage.count({ where: { roomId } });
    await prisma.roomImage.create({
      data: { roomId, url: result.secure_url, order: existingCount },
    });

    revalidatePath(`/partner/dashboard/properties/${propertyId}`);
    await revalidatePropertyPublicPage(propertyId);
    return { success: true as const };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Upload failed";
    return { success: false as const, error: message };
  }
}

export async function deleteMyRoomImage(imageId: string, propertyId: string) {
  const check = await requireEditableProperty(propertyId);
  if (!check.success) return check;
  await assertRoomImageBelongsToProperty(imageId, propertyId);
  await prisma.roomImage.delete({ where: { id: imageId } });
  revalidatePath(`/partner/dashboard/properties/${propertyId}`);
  await revalidatePropertyPublicPage(propertyId);
  return { success: true as const };
}

export async function toggleMyAmenity(propertyId: string, amenityId: string, enabled: boolean) {
  const check = await requireEditableProperty(propertyId);
  if (!check.success) return check;
  if (enabled) {
    await prisma.propertyAmenity.upsert({
      where: { propertyId_amenityId: { propertyId, amenityId } },
      update: {},
      create: { propertyId, amenityId },
    });
  } else {
    await prisma.propertyAmenity.delete({ where: { propertyId_amenityId: { propertyId, amenityId } } });
  }
  revalidatePath(`/partner/dashboard/properties/${propertyId}`);
  await revalidatePropertyPublicPage(propertyId);
  return { success: true as const };
}
