import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";

interface RecordAuditLogInput {
  actorId: string;
  action: string;
  entityType?: string;
  entityId?: string;
  description?: string;
}

/**
 * Append-only audit trail for sensitive Super Admin / Admin actions. Never
 * exposes a delete/update path — callers can only ever create rows.
 */
export async function recordAuditLog(input: RecordAuditLogInput) {
  let ipAddress: string | null = null;
  let userAgent: string | null = null;

  try {
    const headerList = await headers();
    ipAddress = headerList.get("x-forwarded-for")?.split(",")[0]?.trim() ?? headerList.get("x-real-ip");
    userAgent = headerList.get("user-agent");
  } catch {
    // headers() is only available within a request scope (e.g. not when
    // called from the seed script) — audit logging shouldn't ever crash
    // the action that triggered it.
  }

  try {
    await prisma.adminLog.create({
      data: {
        adminId: input.actorId,
        action: input.action,
        entityType: input.entityType,
        entityId: input.entityId,
        description: input.description,
        ipAddress,
        userAgent,
      },
    });
  } catch (error) {
    // Never let audit-log failure block the real action.
    console.error("[audit-log] failed to record entry:", error);
  }
}
