import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import type { Permission } from "@prisma/client";
import { isLastSuperAdmin } from "@/lib/authorization-rules";

export { canManageTarget, isLastSuperAdmin } from "@/lib/authorization-rules";

export class UnauthorizedError extends Error {
  constructor(message = "Sign in required") {
    super(message);
    this.name = "UnauthorizedError";
  }
}

export class ForbiddenError extends Error {
  constructor(message = "You don't have permission to do this") {
    super(message);
    this.name = "ForbiddenError";
  }
}

/** Throws UnauthorizedError/ForbiddenError unless the caller is SUPER_ADMIN. */
export async function requireSuperAdmin() {
  const session = await auth();
  if (!session?.user) throw new UnauthorizedError();
  if (session.user.role !== "SUPER_ADMIN") {
    throw new ForbiddenError("Super Admin access required");
  }
  return session;
}

/**
 * Throws unless the caller is SUPER_ADMIN (always allowed) or an ADMIN who
 * has been explicitly granted this permission. This is the server-side gate
 * for every admin server action — never trust a hidden button or client-side
 * role check instead of calling this.
 */
export async function requirePermission(permission: Permission) {
  const session = await auth();
  if (!session?.user) throw new UnauthorizedError();

  if (session.user.role === "SUPER_ADMIN") return session;

  if (session.user.role !== "ADMIN") {
    throw new ForbiddenError();
  }

  const grant = await prisma.adminPermission.findUnique({
    where: { userId_permission: { userId: session.user.id, permission } },
  });
  if (!grant) {
    throw new ForbiddenError(`Missing permission: ${permission}`);
  }

  return session;
}

/** Throws UnauthorizedError/ForbiddenError unless the caller is a HOTEL_OWNER (admins may also pass — support/testing). */
export async function requireHotelOwner() {
  const session = await auth();
  if (!session?.user) throw new UnauthorizedError();
  if (session.user.role !== "HOTEL_OWNER" && session.user.role !== "ADMIN" && session.user.role !== "SUPER_ADMIN") {
    throw new ForbiddenError("Partner account required");
  }
  return session;
}

/**
 * Confirms the given property belongs to userId (or the caller is an admin).
 * Every partner action that mutates a property/room/image must call this —
 * never rely on the client only sending IDs the owner is "supposed" to have.
 */
export async function assertOwnsProperty(userId: string, propertyId: string, isAdmin: boolean) {
  if (isAdmin) return;
  const property = await prisma.property.findUnique({ where: { id: propertyId }, select: { ownerId: true } });
  if (!property || property.ownerId !== userId) {
    throw new ForbiddenError("You don't have access to this property");
  }
}

/** Live check used by admin-management actions before demote/suspend/delete. */
export async function assertNotLastSuperAdmin(targetUserId: string) {
  const target = await prisma.user.findUnique({ where: { id: targetUserId } });
  if (target?.role !== "SUPER_ADMIN") return;

  const activeSuperAdminCount = await prisma.user.count({
    where: { role: "SUPER_ADMIN", deletedAt: null },
  });
  if (isLastSuperAdmin(activeSuperAdminCount)) {
    throw new ForbiddenError("Can't remove the last Super Admin");
  }
}
