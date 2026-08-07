import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requirePermission, UnauthorizedError } from "@/lib/authorization";
import { ReconciliationPanel } from "@/features/admin/components/reconciliation-panel";

export const metadata: Metadata = { title: "Stripe reconciliation" };
export const dynamic = "force-dynamic";

export default async function AdminReconciliationPage() {
  try {
    await requirePermission("MANAGE_PAYMENTS");
  } catch (error) {
    redirect(error instanceof UnauthorizedError ? "/login?callbackUrl=/admin/reconciliation" : "/admin?forbidden=1");
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">Stripe reconciliation</h1>
        <p className="text-sm text-muted-foreground">
          Compares recent payments in our database against what Stripe actually recorded — a mismatch usually means a
          webhook was missed. Read-only: nothing here changes a booking or payment automatically.
        </p>
      </div>

      <ReconciliationPanel />
    </div>
  );
}
