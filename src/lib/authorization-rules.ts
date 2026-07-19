import type { UserRole } from "@prisma/client";

/**
 * Pure, dependency-free authorization rules — kept separate from
 * authorization.ts (which pulls in NextAuth/Prisma) so they're unit-testable
 * without dragging in the whole auth stack.
 */

/** An ADMIN (even one with MANAGE_ADMINS) can never act on a SUPER_ADMIN or
 * another ADMIN — only a SUPER_ADMIN can. */
export function canManageTarget(actorRole: UserRole, targetRole: UserRole): boolean {
  if (actorRole === "SUPER_ADMIN") return true;
  if (actorRole === "ADMIN") return targetRole !== "SUPER_ADMIN" && targetRole !== "ADMIN";
  return false;
}

export function isLastSuperAdmin(activeSuperAdminCount: number): boolean {
  return activeSuperAdminCount <= 1;
}
