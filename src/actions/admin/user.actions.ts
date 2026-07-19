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
