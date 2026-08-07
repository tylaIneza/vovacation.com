import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { format } from "date-fns";
import { Banknote, Clock, AlertTriangle, ReceiptText } from "lucide-react";
import { requirePermission, UnauthorizedError } from "@/lib/authorization";
import { getAdminRefunds, getRefundSummary } from "@/services/admin/refund.service";
import { StatCard } from "@/components/admin/stat-card";
import { EmptyState } from "@/components/ui/empty-state";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/utils/currency";
import type { RefundStatus } from "@prisma/client";

export const metadata: Metadata = { title: "Refunds" };
export const dynamic = "force-dynamic";

const STATUS_FILTERS: Array<RefundStatus | "ALL"> = ["ALL", "PROCESSED", "PENDING", "FAILED"];

const STATUS_BADGE: Record<RefundStatus, "default" | "secondary" | "destructive"> = {
  PROCESSED: "default",
  PENDING: "secondary",
  FAILED: "destructive",
};

interface AdminRefundsPageProps {
  searchParams: Promise<{ status?: string }>;
}

export default async function AdminRefundsPage({ searchParams }: AdminRefundsPageProps) {
  try {
    await requirePermission("MANAGE_REFUNDS");
  } catch (error) {
    redirect(error instanceof UnauthorizedError ? "/login?callbackUrl=/admin/refunds" : "/admin?forbidden=1");
  }

  const params = await searchParams;
  const statusFilter = params.status && params.status !== "ALL" ? (params.status as RefundStatus) : undefined;

  const [refunds, summary] = await Promise.all([
    getAdminRefunds({ status: statusFilter }),
    getRefundSummary(),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">Refunds</h1>
        <p className="text-sm text-muted-foreground">Every refund issued, whether from a guest cancellation or a manual admin refund.</p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="Total refunded"
          value={formatCurrency(summary.totalRefundedAmount, "USD")}
          icon={Banknote}
          hint={`${summary.totalRefundedCount} refund${summary.totalRefundedCount === 1 ? "" : "s"} all-time`}
          tone="primary"
        />
        <StatCard
          label="Last 30 days"
          value={formatCurrency(summary.last30DaysAmount, "USD")}
          icon={ReceiptText}
          hint={`${summary.last30DaysCount} refund${summary.last30DaysCount === 1 ? "" : "s"}`}
          tone="secondary"
        />
        <StatCard label="Pending" value={summary.pendingCount.toLocaleString()} icon={Clock} tone="accent" />
        <StatCard label="Failed" value={summary.failedCount.toLocaleString()} icon={AlertTriangle} tone="destructive" />
      </div>

      <div className="flex flex-wrap gap-2">
        {STATUS_FILTERS.map((status) => (
          <Link
            key={status}
            href={status === "ALL" ? "/admin/refunds" : `/admin/refunds?status=${status}`}
            className={`rounded-full border px-3 py-1 text-xs font-medium ${
              (params.status ?? "ALL") === status
                ? "border-primary bg-primary-50 text-primary-700"
                : "border-border text-muted-foreground hover:bg-muted"
            }`}
          >
            {status}
          </Link>
        ))}
      </div>

      <div className="overflow-x-auto rounded-xl border border-border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Booking</TableHead>
              <TableHead>Guest</TableHead>
              <TableHead>Item</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Reason</TableHead>
              <TableHead>Processed by</TableHead>
              <TableHead>Date</TableHead>
              <TableHead className="text-right">Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {refunds.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8}>
                  <EmptyState icon={Banknote} title="No refunds found" bordered={false} className="py-10" />
                </TableCell>
              </TableRow>
            ) : (
              refunds.map((refund) => (
                <TableRow key={refund.id}>
                  <TableCell className="font-medium">
                    {refund.bookingNumber}
                    <br />
                    <span className="text-xs text-muted-foreground">{refund.kind === "stay" ? "Stay" : "Experience"}</span>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {refund.guestName}
                    <br />
                    <span className="text-xs">{refund.guestEmail}</span>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{refund.itemName}</TableCell>
                  <TableCell>{formatCurrency(refund.amount, refund.currency)}</TableCell>
                  <TableCell className="max-w-xs text-muted-foreground">{refund.reason ?? "—"}</TableCell>
                  <TableCell className="text-muted-foreground">{refund.processedByName ?? "Automatic"}</TableCell>
                  <TableCell className="text-muted-foreground">{format(refund.createdAt, "MMM d, yyyy")}</TableCell>
                  <TableCell className="text-right">
                    <Badge variant={STATUS_BADGE[refund.status]}>{refund.status}</Badge>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
