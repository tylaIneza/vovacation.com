import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { format } from "date-fns";
import { ShieldAlert } from "lucide-react";
import { requirePermission, UnauthorizedError } from "@/lib/authorization";
import { getFraudFlags } from "@/services/admin/fraud.service";
import { RunFraudScanButton } from "@/features/admin/components/run-fraud-scan-button";
import { FraudFlagActions } from "@/components/admin/fraud-flag-actions";
import { EmptyState } from "@/components/ui/empty-state";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/utils/currency";
import type { FraudFlagStatus, FraudFlagSeverity } from "@prisma/client";

export const metadata: Metadata = { title: "Fraud monitoring" };
export const dynamic = "force-dynamic";

const STATUS_FILTERS: FraudFlagStatus[] = ["OPEN", "REVIEWED", "DISMISSED"];

const SEVERITY_BADGE: Record<FraudFlagSeverity, "default" | "secondary" | "destructive"> = {
  LOW: "secondary",
  MEDIUM: "default",
  HIGH: "destructive",
};

interface AdminFraudPageProps {
  searchParams: Promise<{ status?: string }>;
}

export default async function AdminFraudPage({ searchParams }: AdminFraudPageProps) {
  try {
    await requirePermission("MANAGE_PAYMENTS");
  } catch (error) {
    redirect(error instanceof UnauthorizedError ? "/login?callbackUrl=/admin/fraud" : "/admin?forbidden=1");
  }

  const params = await searchParams;
  const status = (params.status as FraudFlagStatus | undefined) ?? "OPEN";
  const flags = await getFraudFlags({ status });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold">Fraud monitoring</h1>
          <p className="text-sm text-muted-foreground">
            Rule-based signals, not machine learning — each flag names the exact condition that triggered it.
          </p>
        </div>
        <RunFraudScanButton />
      </div>

      <div className="flex flex-wrap gap-2">
        {STATUS_FILTERS.map((s) => (
          <Link
            key={s}
            href={`/admin/fraud?status=${s}`}
            className={`rounded-full border px-3 py-1 text-xs font-medium ${
              status === s
                ? "border-primary bg-primary-50 text-primary-700"
                : "border-border text-muted-foreground hover:bg-muted"
            }`}
          >
            {s}
          </Link>
        ))}
      </div>

      <div className="overflow-x-auto rounded-xl border border-border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Reason</TableHead>
              <TableHead>User</TableHead>
              <TableHead>Booking</TableHead>
              <TableHead>Severity</TableHead>
              <TableHead>Flagged</TableHead>
              {status !== "OPEN" ? <TableHead>Reviewed by</TableHead> : null}
              {status === "OPEN" ? <TableHead className="text-right">Actions</TableHead> : null}
            </TableRow>
          </TableHeader>
          <TableBody>
            {flags.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6}>
                  <EmptyState icon={ShieldAlert} title="No flags" bordered={false} className="py-10" />
                </TableCell>
              </TableRow>
            ) : (
              flags.map((flag) => (
                <TableRow key={flag.id}>
                  <TableCell className="max-w-xs font-medium">{flag.reason}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {flag.user ? (
                      <>
                        {flag.user.firstName} {flag.user.lastName}
                        <br />
                        <span className="text-xs">{flag.user.email}</span>
                      </>
                    ) : (
                      "—"
                    )}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {flag.booking ? (
                      <>
                        {flag.booking.bookingNumber}
                        <br />
                        <span className="text-xs">{formatCurrency(flag.booking.totalAmount.toNumber(), flag.booking.currency)}</span>
                      </>
                    ) : (
                      "—"
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge variant={SEVERITY_BADGE[flag.severity]}>{flag.severity}</Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{format(flag.createdAt, "MMM d, yyyy")}</TableCell>
                  {status !== "OPEN" ? (
                    <TableCell className="text-muted-foreground">
                      {flag.reviewedBy ? `${flag.reviewedBy.firstName} ${flag.reviewedBy.lastName}` : "—"}
                    </TableCell>
                  ) : null}
                  {status === "OPEN" ? (
                    <TableCell>
                      <FraudFlagActions flagId={flag.id} />
                    </TableCell>
                  ) : null}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
