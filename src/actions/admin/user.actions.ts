"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requirePermission, canManageTarget, assertNotLastSuperAdmin, ForbiddenError } from "@/lib/authorization";
import { recordAuditLog } from "@/lib/audit-log";
import type { UserRole } from "@prisma/client";

/**
 * General user management (the /admin/users page) is scoped to
 * customers/hotel-owners only. Creating or changing ADMIN/SUPER_ADMIN
 * accounts always goes through the dedicated, Super-Admin-only actions in
 * admin-management.actions.ts — this keeps privilege escalation impossible
 * to reach from this generic role-toggle.
 */
export async function updateUserRole(userId: string, role: UserRole) {
  const session = await requirePermission("MANAGE_USERS");

  if (session.user.id === userId) {
    return { success: false as const, error: "You can't change your own role here" };
  }
  if (role === "ADMIN" || role === "SUPER_ADMIN") {
    return { success: false as const, error: "Use Admin management to grant admin access" };
  }

  const target = await prisma.user.findUnique({ where: { id: userId } });
  if (!target) return { success: false as const, error: "User not found" };

  if (!canManageTarget(session.user.role, target.role)) {
    return { success: false as const, error: "You don't have permission to manage this account" };
  }

  await prisma.user.update({ where: { id: userId }, data: { role } });

  await recordAuditLog({
    actorId: session.user.id,
    action: "CHANGE_USER_ROLE",
    entityType: "User",
    entityId: userId,
    description: `Changed ${target.email}'s role from ${target.role} to ${role}`,
  });

  revalidatePath("/admin/users");
  return { success: true as const };
}

export async function toggleUserActive(userId: string, active: boolean) {
  const session = await requirePermission("MANAGE_USERS");
  if (session.user.id === userId && !active) {
    return { success: false as const, error: "You can't deactivate your own account" };
  }

  const target = await prisma.user.findUnique({ where: { id: userId } });
  if (!target) return { success: false as const, error: "User not found" };

  if (!canManageTarget(session.user.role, target.role)) {
    return { success: false as const, error: "You don't have permission to manage this account" };
  }

  if (!active) {
    try {
      await assertNotLastSuperAdmin(userId);
    } catch (error) {
      if (error instanceof ForbiddenError) return { success: false as const, error: error.message };
      throw error;
    }
  }

  await prisma.user.update({
    where: { id: userId },
    data: { deletedAt: active ? null : new Date() },
  });

  await recordAuditLog({
    actorId: session.user.id,
    action: active ? "REACTIVATE_USER" : "SUSPEND_USER",
    entityType: "User",
    entityId: userId,
    description: `${active ? "Reactivated" : "Suspended"} ${target.email}`,
  });

  revalidatePath("/admin/users");
  return { success: true as const };
}

/**
 * A true, irreversible delete — distinct from toggleUserActive's soft
 * delete. Only permitted when the account has no history that a delete
 * would either destroy (reviews/wishlist/saved searches cascade away
 * silently) or orphan (bookings/payments/properties owned would otherwise
 * hit a foreign-key error) — deactivation is the right call for any of
 * those, so this refuses rather than surprising an admin with data loss.
 */
export async function deleteUserPermanently(userId: string) {
  const session = await requirePermission("MANAGE_USERS");

  if (session.user.id === userId) {
    return { success: false as const, error: "You can't delete your own account" };
  }

  const target = await prisma.user.findUnique({ where: { id: userId } });
  if (!target) return { success: false as const, error: "User not found" };

  if (target.role === "ADMIN" || target.role === "SUPER_ADMIN") {
    return { success: false as const, error: "Use Admin management to remove admin accounts" };
  }

  if (!canManageTarget(session.user.role, target.role)) {
    return { success: false as const, error: "You don't have permission to manage this account" };
  }

  const [
    propertiesOwned,
    propertiesReviewed,
    bookings,
    payments,
    experienceBookings,
    experiencePayments,
    adminLogsAsActor,
    permissionsGranted,
  ] = await Promise.all([
    prisma.property.count({ where: { ownerId: userId } }),
    prisma.property.count({ where: { reviewedById: userId } }),
    prisma.booking.count({ where: { userId } }),
    prisma.payment.count({ where: { userId } }),
    prisma.experienceBooking.count({ where: { userId } }),
    prisma.experiencePayment.count({ where: { userId } }),
    prisma.adminLog.count({ where: { adminId: userId } }),
    prisma.adminPermission.count({ where: { grantedById: userId } }),
  ]);

  const blockers: string[] = [];
  if (propertiesOwned > 0) blockers.push(`${propertiesOwned} propert${propertiesOwned === 1 ? "y" : "ies"} owned`);
  if (propertiesReviewed > 0) {
    blockers.push(`${propertiesReviewed} property review decision${propertiesReviewed === 1 ? "" : "s"} they made`);
  }
  if (bookings > 0) blockers.push(`${bookings} booking${bookings === 1 ? "" : "s"}`);
  if (payments > 0) blockers.push(`${payments} payment${payments === 1 ? "" : "s"}`);
  if (experienceBookings > 0) {
    blockers.push(`${experienceBookings} experience booking${experienceBookings === 1 ? "" : "s"}`);
  }
  if (experiencePayments > 0) {
    blockers.push(`${experiencePayments} experience payment${experiencePayments === 1 ? "" : "s"}`);
  }
  if (adminLogsAsActor > 0) blockers.push("admin activity history");
  if (permissionsGranted > 0) blockers.push("permission grants they issued to other admins");

  if (blockers.length > 0) {
    return {
      success: false as const,
      error: `Can't permanently delete — this account has ${blockers.join(", ")}. Deactivate it instead to preserve that history.`,
    };
  }

  await prisma.user.delete({ where: { id: userId } });

  await recordAuditLog({
    actorId: session.user.id,
    action: "DELETE_USER",
    entityType: "User",
    entityId: userId,
    description: `Permanently deleted ${target.email}`,
  });

  revalidatePath("/admin/users");
  return { success: true as const };
}
