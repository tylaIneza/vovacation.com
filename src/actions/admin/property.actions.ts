"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { cloudinary } from "@/lib/cloudinary";
import { requirePermission } from "@/lib/authorization";
import { recordAuditLog } from "@/lib/audit-log";
import { EmailService } from "@/lib/email/email-service";
import { logger } from "@/lib/logger";
import { validateImageBuffer } from "@/lib/image-validation";
import { invalidateCache, CACHE_KEYS } from "@/lib/cache";
import {
  propertySchema,
  roomSchema,
  type PropertyInput,
  type RoomInput,
} from "@/features/admin/schemas";

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

function firstError(error: unknown, fallback: string) {
  if (error && typeof error === "object" && "issues" in error) {
    const issues = (error as { issues: { message: string }[] }).issues;
    return issues[0]?.message ?? fallback;
  }
  return fallback;
}

/**
 * The public /hotel/[slug] page is ISR'd (revalidate: 300) — every action
 * here that changes what it displays (rooms, images, amenities, approval
 * status, name/description) needs to invalidate it on demand too, not just
 * wait out the revalidate window. Looked up by id since most callers only
 * have that in scope, not the slug; a no-op if the property isn't public
 * yet (draft/rejected), which is fine — nothing is cached for it.
 */
async function revalidatePropertyPublicPage(propertyId: string) {
  const property = await prisma.property.findUnique({ where: { id: propertyId }, select: { slug: true } });
  if (property) revalidatePath(`/hotel/${property.slug}`);
}

export async function createProperty(input: PropertyInput) {
  const session = await requirePermission("MANAGE_PROPERTIES");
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

  await recordAuditLog({
    actorId: session.user.id,
    action: "CREATE_PROPERTY",
    entityType: "Property",
    entityId: property.id,
    description: `Created property "${property.name}"`,
  });

  revalidatePath("/admin/properties");
  return { success: true as const, propertyId: property.id };
}

export async function updateProperty(propertyId: string, input: PropertyInput) {
  await requirePermission("MANAGE_PROPERTIES");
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

  revalidatePath("/admin/properties");
  revalidatePath(`/admin/properties/${propertyId}`);
  revalidatePath(`/hotel/${parsed.data.slug}`);
  return { success: true as const };
}

type ReviewDecision = "APPROVED" | "REJECTED" | "CHANGES_REQUESTED" | "SUSPENDED" | "ARCHIVED";

/**
 * Decides a partner-submitted property. REJECTED/CHANGES_REQUESTED require a
 * reason so the owner knows what to fix and can resubmit — the reason is
 * stored on the property and the owner is notified via the existing
 * Notification model.
 */
const REVIEW_DECISIONS_SET: ReviewDecision[] = ["APPROVED", "REJECTED", "CHANGES_REQUESTED"];

export async function reviewProperty(propertyId: string, decision: ReviewDecision, reason?: string) {
  const session = await requirePermission("APPROVE_PROPERTIES");

  if ((decision === "REJECTED" || decision === "CHANGES_REQUESTED") && !reason?.trim()) {
    return { success: false as const, error: "A reason is required for this decision" };
  }

  const current = await prisma.property.findUnique({ where: { id: propertyId }, select: { status: true, name: true } });
  if (!current) return { success: false as const, error: "Property not found" };

  // APPROVE/REJECT/REQUEST CHANGES are review decisions — they only make
  // sense while a submission is actually pending review. SUSPEND applies to
  // a currently-live property. ARCHIVE is a broader retire-this-listing
  // action, allowed from anywhere except an already-archived property.
  if (REVIEW_DECISIONS_SET.includes(decision) && current.status !== "SUBMITTED" && current.status !== "PENDING") {
    return { success: false as const, error: `"${current.name}" isn't awaiting review (current status: ${current.status})` };
  }
  if (decision === "SUSPENDED" && current.status !== "APPROVED") {
    return { success: false as const, error: `Only an approved property can be suspended (current status: ${current.status})` };
  }
  if (decision === "ARCHIVED" && current.status === "ARCHIVED") {
    return { success: false as const, error: `"${current.name}" is already archived` };
  }

  const property = await prisma.property.update({
    where: { id: propertyId },
    data: {
      status: decision,
      reviewedAt: new Date(),
      reviewedById: session.user.id,
      rejectionReason: decision === "REJECTED" || decision === "CHANGES_REQUESTED" ? reason!.trim() : null,
    },
    include: { owner: { select: { firstName: true, email: true } } },
  });

  await recordAuditLog({
    actorId: session.user.id,
    action: `PROPERTY_REVIEW_${decision}`,
    entityType: "Property",
    entityId: propertyId,
    description: `${decision === "APPROVED" ? "Approved" : decision === "REJECTED" ? "Rejected" : "Reviewed"} "${property.name}"${reason ? `: ${reason}` : ""}`,
  });

  const messages: Record<ReviewDecision, string> = {
    APPROVED: `Great news — "${property.name}" has been approved and is now live.`,
    REJECTED: `"${property.name}" was rejected: ${reason}`,
    CHANGES_REQUESTED: `Changes are needed on "${property.name}": ${reason}`,
    SUSPENDED: `"${property.name}" has been suspended and is no longer visible to guests.`,
    ARCHIVED: `"${property.name}" has been archived.`,
  };
  await prisma.notification.create({
    data: { userId: property.ownerId, title: "Property review update", message: messages[decision] },
  });

  logger.info("admin.property_review_decision", { propertyId, decision, adminId: session.user.id });

  if (decision === "APPROVED") {
    const origin = process.env.NEXTAUTH_URL ?? "http://localhost:3000";
    await EmailService.sendPartnerApproval(property.owner.email, {
      ownerName: property.owner.firstName,
      propertyName: property.name,
      propertyUrl: `${origin}/hotel/${property.slug}`,
    });
  }

  revalidatePath("/admin/properties");
  revalidatePath(`/admin/properties/${propertyId}`);
  revalidatePath(`/hotel/${property.slug}`);
  if (decision === "APPROVED") await invalidateCache(`${CACHE_KEYS.featuredProperties}:8`);
  return { success: true as const };
}

export async function toggleFeatured(propertyId: string, featured: boolean) {
  const session = await requirePermission("MANAGE_PROPERTIES");
  const property = await prisma.property.update({ where: { id: propertyId }, data: { featured } });

  await recordAuditLog({
    actorId: session.user.id,
    action: featured ? "FEATURE_PROPERTY" : "UNFEATURE_PROPERTY",
    entityType: "Property",
    entityId: propertyId,
    description: `${featured ? "Featured" : "Unfeatured"} "${property.name}"`,
  });

  revalidatePath("/admin/properties");
  revalidatePath("/"); // featured properties drive the homepage's FeaturedStays section
  await invalidateCache(`${CACHE_KEYS.featuredProperties}:8`);
  return { success: true as const };
}

export async function deleteProperty(propertyId: string) {
  const session = await requirePermission("MANAGE_PROPERTIES");
  const property = await prisma.property.update({
    where: { id: propertyId },
    data: { deletedAt: new Date() },
  });

  await recordAuditLog({
    actorId: session.user.id,
    action: "DELETE_PROPERTY",
    entityType: "Property",
    entityId: propertyId,
    description: `Archived property "${property.name}"`,
  });

  revalidatePath("/admin/properties");
  revalidatePath(`/hotel/${property.slug}`);
  return { success: true as const };
}

export async function restoreProperty(propertyId: string) {
  const session = await requirePermission("MANAGE_PROPERTIES");

  const existing = await prisma.property.findUnique({ where: { id: propertyId } });
  if (!existing) return { success: false as const, error: "Property not found" };

  const property = await prisma.property.update({
    where: { id: propertyId },
    data: { deletedAt: null },
  });

  await recordAuditLog({
    actorId: session.user.id,
    action: "RESTORE_PROPERTY",
    entityType: "Property",
    entityId: propertyId,
    description: `Restored archived property "${property.name}"`,
  });

  revalidatePath("/admin/properties");
  revalidatePath("/admin/properties/deleted");
  return { success: true as const };
}

/**
 * A true, irreversible delete — distinct from deleteProperty's archive
 * (soft delete, above). Only reachable from the deleted-properties trash
 * view (already-archived properties), and re-checked here too: refuses
 * unless the property is already archived, and unless it has zero
 * bookings ever. Booking has no cascade delete from Property (see
 * Property/Booking in schema.prisma) by design — a booking carries real
 * payment/refund/review history that must never be silently destroyed,
 * so this never attempts to force through a delete that would need to
 * take those down with it. Everything else (images, amenities, rooms and
 * their own images/availability, wishlist entries, deals) cascades away
 * automatically per the relations declared on Property.
 */
export async function deletePropertyPermanently(propertyId: string) {
  const session = await requirePermission("MANAGE_PROPERTIES");

  const property = await prisma.property.findUnique({ where: { id: propertyId } });
  if (!property) return { success: false as const, error: "Property not found" };

  if (!property.deletedAt) {
    return { success: false as const, error: "Archive this property first, then permanently delete it." };
  }

  const bookingCount = await prisma.booking.count({ where: { propertyId } });
  if (bookingCount > 0) {
    return {
      success: false as const,
      error: `Can't permanently delete — this property has ${bookingCount} booking${bookingCount === 1 ? "" : "s"}, which would destroy real payment and review history. It stays archived instead.`,
    };
  }

  await prisma.property.delete({ where: { id: propertyId } });

  await recordAuditLog({
    actorId: session.user.id,
    action: "PERMANENTLY_DELETE_PROPERTY",
    entityType: "Property",
    entityId: propertyId,
    description: `Permanently deleted "${property.name}" (${property.slug})`,
  });

  revalidatePath("/admin/properties/deleted");
  return { success: true as const };
}

export async function createRoom(propertyId: string, input: RoomInput) {
  await requirePermission("MANAGE_PROPERTIES");
  const parsed = roomSchema.safeParse(input);
  if (!parsed.success) return { success: false as const, error: firstError(parsed.error, "Invalid input") };

  await prisma.room.create({ data: { propertyId, ...parsed.data } });
  revalidatePath(`/admin/properties/${propertyId}`);
  await revalidatePropertyPublicPage(propertyId);
  return { success: true as const };
}

export async function updateRoom(roomId: string, propertyId: string, input: RoomInput) {
  await requirePermission("MANAGE_PROPERTIES");
  const parsed = roomSchema.safeParse(input);
  if (!parsed.success) return { success: false as const, error: firstError(parsed.error, "Invalid input") };

  await prisma.room.update({ where: { id: roomId }, data: parsed.data });
  revalidatePath(`/admin/properties/${propertyId}`);
  await revalidatePropertyPublicPage(propertyId);
  return { success: true as const };
}

export async function deleteRoom(roomId: string, propertyId: string) {
  await requirePermission("MANAGE_PROPERTIES");
  await prisma.room.update({ where: { id: roomId }, data: { deletedAt: new Date() } });
  revalidatePath(`/admin/properties/${propertyId}`);
  await revalidatePropertyPublicPage(propertyId);
  return { success: true as const };
}

export async function uploadPropertyImage(propertyId: string, formData: FormData) {
  await requirePermission("MANAGE_PROPERTIES");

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

    revalidatePath(`/admin/properties/${propertyId}`);
    await revalidatePropertyPublicPage(propertyId);
    return { success: true as const };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Upload failed";
    return { success: false as const, error: message };
  }
}

export async function deletePropertyImage(imageId: string, propertyId: string) {
  await requirePermission("MANAGE_PROPERTIES");
  await prisma.propertyImage.delete({ where: { id: imageId } });
  revalidatePath(`/admin/properties/${propertyId}`);
  await revalidatePropertyPublicPage(propertyId);
  return { success: true as const };
}

export async function setCoverImage(imageId: string, propertyId: string) {
  await requirePermission("MANAGE_PROPERTIES");
  await prisma.$transaction([
    prisma.propertyImage.updateMany({ where: { propertyId }, data: { isCover: false } }),
    prisma.propertyImage.update({ where: { id: imageId }, data: { isCover: true } }),
  ]);
  revalidatePath(`/admin/properties/${propertyId}`);
  await revalidatePropertyPublicPage(propertyId);
  return { success: true as const };
}

export async function uploadRoomImage(roomId: string, propertyId: string, formData: FormData) {
  await requirePermission("MANAGE_PROPERTIES");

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

    revalidatePath(`/admin/properties/${propertyId}`);
    await revalidatePropertyPublicPage(propertyId);
    return { success: true as const };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Upload failed";
    return { success: false as const, error: message };
  }
}

export async function deleteRoomImage(imageId: string, propertyId: string) {
  await requirePermission("MANAGE_PROPERTIES");
  await prisma.roomImage.delete({ where: { id: imageId } });
  revalidatePath(`/admin/properties/${propertyId}`);
  await revalidatePropertyPublicPage(propertyId);
  return { success: true as const };
}

export async function toggleAmenity(propertyId: string, amenityId: string, enabled: boolean) {
  await requirePermission("MANAGE_PROPERTIES");
  if (enabled) {
    await prisma.propertyAmenity.upsert({
      where: { propertyId_amenityId: { propertyId, amenityId } },
      update: {},
      create: { propertyId, amenityId },
    });
  } else {
    await prisma.propertyAmenity.delete({
      where: { propertyId_amenityId: { propertyId, amenityId } },
    });
  }
  revalidatePath(`/admin/properties/${propertyId}`);
  await revalidatePropertyPublicPage(propertyId);
  return { success: true as const };
}
