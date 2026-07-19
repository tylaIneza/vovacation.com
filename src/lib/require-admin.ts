import { auth } from "@/lib/auth";

/**
 * Shared guard for admin server actions — throws unless the caller is at
 * least ADMIN. Prefer `requirePermission()` from `@/lib/authorization` for
 * anything that should be individually delegable; this is the coarse floor.
 */
export async function requireAdmin() {
  const session = await auth();
  if (!session?.user || (session.user.role !== "ADMIN" && session.user.role !== "SUPER_ADMIN")) {
    throw new Error("Admin access required");
  }
  return session;
}
