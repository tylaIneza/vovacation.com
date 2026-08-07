"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/authorization";
import { recordAuditLog } from "@/lib/audit-log";
import { runFraudScan, updateFraudFlagStatus } from "@/services/admin/fraud.service";

export async function runFraudScanAction() {
  await requirePermission("MANAGE_PAYMENTS");
  const result = await runFraudScan();
  revalidatePath("/admin/fraud");
  return result;
}

export async function reviewFraudFlagAction(flagId: string, status: "REVIEWED" | "DISMISSED") {
  const session = await requirePermission("MANAGE_PAYMENTS");
  await updateFraudFlagStatus(flagId, status, session.user.id);

  await recordAuditLog({
    actorId: session.user.id,
    action: `FRAUD_FLAG_${status}`,
    entityType: "FraudFlag",
    entityId: flagId,
  });

  revalidatePath("/admin/fraud");
  return { success: true as const };
}
