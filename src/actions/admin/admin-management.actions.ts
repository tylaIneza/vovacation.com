"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/password";
import { requireSuperAdmin, assertNotLastSuperAdmin, ForbiddenError } from "@/lib/authorization";
import { recordAuditLog } from "@/lib/audit-log";
import { generateReferralCode } from "@/services/referral.service";
import {
  createAdminSchema,
  createSuperAdminSchema,
  type CreateAdminInput,
  type CreateSuperAdminInput,
} from "@/features/admin/schemas-admin";
import type { Permission } from "@prisma/client";

function firstError(error: unknown, fallback: string) {
  if (error && typeof error === "object" && "issues" in error) {
    const issues = (error as { issues: { message: string }[] }).issues;
    return issues[0]?.message ?? fallback;
  }
  return fallback;
}

export async function createAdmin(input: CreateAdminInput) {
  const session = await requireSuperAdmin();
  const parsed = createAdminSchema.safeParse(input);
  if (!parsed.success) return { success: false as const, error: firstError(parsed.error, "Invalid input") };

  const existing = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  if (existing) return { success: false as const, error: "An account with this email already exists" };

  const passwordHash = await hashPassword(parsed.data.password);
  const admin = await prisma.user.create({
    data: {
      firstName: parsed.data.firstName,
      lastName: parsed.data.lastName,
      email: parsed.data.email,
      passwordHash,
      role: "ADMIN",
      emailVerified: new Date(),
      referralCode: generateReferralCode(),
    },
  });

  if (parsed.data.permissions.length > 0) {
    await prisma.adminPermission.createMany({
      data: parsed.data.permissions.map((permission) => ({
        userId: admin.id,
        permission,
        grantedById: session.user.id,
      })),
    });
  }

  await recordAuditLog({
    actorId: session.user.id,
    action: "CREATE_ADMIN",
    entityType: "User",
    entityId: admin.id,
    description: `Created admin ${admin.email} with permissions: ${parsed.data.permissions.join(", ") || "none"}`,
  });

  revalidatePath("/admin/admins");
  return { success: true as const };
}

export async function createSuperAdmin(input: CreateSuperAdminInput) {
  const session = await requireSuperAdmin();
  const parsed = createSuperAdminSchema.safeParse(input);
  if (!parsed.success) return { success: false as const, error: firstError(parsed.error, "Invalid input") };

  const existing = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  if (existing) return { success: false as const, error: "An account with this email already exists" };

  const passwordHash = await hashPassword(parsed.data.password);
  const newSuperAdmin = await prisma.user.create({
    data: {
      firstName: parsed.data.firstName,
      lastName: parsed.data.lastName,
      email: parsed.data.email,
      passwordHash,
      role: "SUPER_ADMIN",
      emailVerified: new Date(),
      referralCode: generateReferralCode(),
    },
  });

  await recordAuditLog({
    actorId: session.user.id,
    action: "CREATE_SUPER_ADMIN",
    entityType: "User",
    entityId: newSuperAdmin.id,
    description: `Created Super Admin ${newSuperAdmin.email}`,
  });

  revalidatePath("/admin/admins");
  return { success: true as const };
}

export async function updateAdminPermissions(userId: string, permissions: Permission[]) {
  const session = await requireSuperAdmin();

  const target = await prisma.user.findUnique({ where: { id: userId } });
  if (!target || target.role !== "ADMIN") {
    return { success: false as const, error: "This account isn't a delegable Admin" };
  }

  await prisma.$transaction([
    prisma.adminPermission.deleteMany({ where: { userId } }),
    ...(permissions.length > 0
      ? [
          prisma.adminPermission.createMany({
            data: permissions.map((permission) => ({
              userId,
              permission,
              grantedById: session.user.id,
            })),
          }),
        ]
      : []),
  ]);

  await recordAuditLog({
    actorId: session.user.id,
    action: "UPDATE_ADMIN_PERMISSIONS",
    entityType: "User",
    entityId: userId,
    description: `Set ${target.email}'s permissions to: ${permissions.join(", ") || "none"}`,
  });

  revalidatePath("/admin/admins");
  return { success: true as const };
}

export async function suspendAdmin(userId: string) {
  const session = await requireSuperAdmin();
  if (session.user.id === userId) {
    return { success: false as const, error: "You can't suspend your own account" };
  }

  try {
    await assertNotLastSuperAdmin(userId);
  } catch (error) {
    if (error instanceof ForbiddenError) return { success: false as const, error: error.message };
    throw error;
  }

  const target = await prisma.user.update({ where: { id: userId }, data: { deletedAt: new Date() } });

  await recordAuditLog({
    actorId: session.user.id,
    action: "SUSPEND_ADMIN",
    entityType: "User",
    entityId: userId,
    description: `Suspended ${target.email}`,
  });

  revalidatePath("/admin/admins");
  return { success: true as const };
}

export async function reactivateAdmin(userId: string) {
  const session = await requireSuperAdmin();
  const target = await prisma.user.update({ where: { id: userId }, data: { deletedAt: null } });

  await recordAuditLog({
    actorId: session.user.id,
    action: "REACTIVATE_ADMIN",
    entityType: "User",
    entityId: userId,
    description: `Reactivated ${target.email}`,
  });

  revalidatePath("/admin/admins");
  return { success: true as const };
}
