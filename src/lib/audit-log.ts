import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import type { AuditResult, Prisma } from "@prisma/client";
import { getRequestId } from "@/lib/request-context";
import { captureEvent } from "@/lib/analytics/posthog-server";

interface RecordAuditLogInput {
  /** Optional — a failed login attempt against an email with no matching
   * account has no valid User id to attach to (see the AuditResult enum's
   * doc comment in schema.prisma). Every other caller still passes a real
   * actor id. */
  actorId?: string;
  action: string;
  entityType?: string;
  entityId?: string;
  description?: string;
  result?: AuditResult;
  /** Structured before/after state for changes worth diffing (permission
   * grants, coupon edits, property status changes, ...) — description
   * stays for free-text context, these are for machine-diffable state. Not
   * every action has a meaningful diff (LOGIN, LOGOUT) — omit both when
   * there isn't one rather than logging `{}`. */
  previousValue?: Prisma.InputJsonValue;
  newValue?: Prisma.InputJsonValue;
}

/**
 * Append-only audit trail — originally admin-actions-only (hence the
 * `AdminLog` table/model name, kept as-is rather than renamed; see
 * schema.prisma), now also covers guest-facing security events (logins,
 * failed logins, password/profile changes, bookings, refunds, payments —
 * see docs/Security.md for the full list of call sites). Never exposes a
 * delete/update path — callers can only ever create rows.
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

  const requestId = await getRequestId();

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
        requestId,
        result: input.result ?? "SUCCESS",
        previousValue: input.previousValue,
        newValue: input.newValue,
      },
    });
  } catch (error) {
    // Never let audit-log failure block the real action.
    console.error("[audit-log] failed to record entry:", error);
  }

  // Every audit-logged action that has a real actor rides along to
  // PostHog too — this is what covers the "admin actions" event category
  // from docs/Monitoring.md's Analytics section without hand-wiring
  // captureEvent into every admin action file individually. `audit_`
  // prefix keeps these namespaced separately from the more specific
  // funnel events captured directly at their own call sites (booking
  // created, login, etc.) — some overlap between the two is fine, they
  // serve different analyses (audit trail vs. product funnel).
  if (input.actorId) {
    captureEvent(input.actorId, `audit_${input.action.toLowerCase()}`, {
      entityType: input.entityType,
      entityId: input.entityId,
      result: input.result ?? "SUCCESS",
    });
  }
}
