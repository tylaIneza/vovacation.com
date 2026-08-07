"use server";

import { requirePermission } from "@/lib/authorization";
import { reconcilePayments } from "@/services/admin/reconciliation.service";

export async function runPaymentReconciliationAction(days: number, limit: number) {
  await requirePermission("MANAGE_PAYMENTS");
  return reconcilePayments(days, limit);
}
