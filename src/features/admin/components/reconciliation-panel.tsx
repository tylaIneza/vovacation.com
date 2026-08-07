"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Loader2, PlayCircle, CheckCircle2, SearchX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState } from "@/components/ui/empty-state";
import { runPaymentReconciliationAction } from "@/actions/admin/reconciliation.actions";
import { formatCurrency } from "@/utils/currency";
import type { ReconciliationOutcome, ReconciliationReport } from "@/services/admin/reconciliation.service";

const OUTCOME_BADGE: Record<ReconciliationOutcome, "default" | "secondary" | "destructive"> = {
  match: "default",
  status_mismatch: "destructive",
  amount_mismatch: "destructive",
  not_found_on_stripe: "destructive",
  check_failed: "secondary",
};

const OUTCOME_LABEL: Record<ReconciliationOutcome, string> = {
  match: "Match",
  status_mismatch: "Status mismatch",
  amount_mismatch: "Amount mismatch",
  not_found_on_stripe: "Not found on Stripe",
  check_failed: "Check failed",
};

const DAYS = 7;
const LIMIT = 50;

export function ReconciliationPanel() {
  const [report, setReport] = useState<ReconciliationReport | null>(null);
  const [running, setRunning] = useState(false);

  async function run() {
    setRunning(true);
    const result = await runPaymentReconciliationAction(DAYS, LIMIT);
    setRunning(false);
    setReport(result);

    if (!result.configured) {
      toast.error("Stripe isn't configured — nothing to reconcile");
      return;
    }
    const mismatches = result.rows.filter((r) => r.outcome !== "match").length;
    if (mismatches > 0) {
      toast.warning(`${mismatches} mismatch${mismatches === 1 ? "" : "es"} found`);
    } else {
      toast.success("All checked payments match Stripe");
    }
  }

  return (
    <div className="space-y-4">
      <Button className="gap-2" onClick={run} disabled={running}>
        {running ? <Loader2 className="h-4 w-4 animate-spin" /> : <PlayCircle className="h-4 w-4" />}
        {running ? "Checking against Stripe…" : `Run reconciliation (last ${DAYS} days, up to ${LIMIT} payments)`}
      </Button>

      {report && report.configured && report.rows.length > 0 ? (
        <div className="overflow-x-auto rounded-xl border border-border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Booking</TableHead>
                <TableHead>Local status</TableHead>
                <TableHead>Stripe status</TableHead>
                <TableHead>Local amount</TableHead>
                <TableHead>Stripe amount</TableHead>
                <TableHead>Detail</TableHead>
                <TableHead className="text-right">Outcome</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {report.rows.map((row) => (
                <TableRow key={row.paymentId}>
                  <TableCell className="font-medium">
                    {row.bookingNumber}
                    <br />
                    <span className="text-xs text-muted-foreground">{row.kind === "stay" ? "Stay" : "Experience"}</span>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{row.localStatus}</TableCell>
                  <TableCell className="text-muted-foreground">{row.stripePaymentStatus ?? "—"}</TableCell>
                  <TableCell>{formatCurrency(row.localAmount, row.currency)}</TableCell>
                  <TableCell>
                    {row.stripeAmountTotal != null ? formatCurrency(row.stripeAmountTotal, row.currency) : "—"}
                  </TableCell>
                  <TableCell className="max-w-xs text-xs text-muted-foreground">{row.detail}</TableCell>
                  <TableCell className="text-right">
                    <Badge variant={OUTCOME_BADGE[row.outcome]}>{OUTCOME_LABEL[row.outcome]}</Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : null}

      {report && report.configured && report.rows.length === 0 ? (
        <EmptyState
          icon={CheckCircle2}
          title="Nothing to check"
          description="No Stripe payments found in this window."
          className="py-10"
        />
      ) : null}

      {report && !report.configured ? (
        <EmptyState
          icon={SearchX}
          title="Stripe isn't configured"
          description="Set STRIPE_SECRET_KEY to enable reconciliation."
          className="py-10"
        />
      ) : null}
    </div>
  );
}
