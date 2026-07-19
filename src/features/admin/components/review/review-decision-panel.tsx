"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CheckCircle2, XCircle, MessageSquareWarning } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { reviewProperty } from "@/actions/admin/property.actions";

const UNDER_REVIEW_STATUSES = ["SUBMITTED", "PENDING"];

export function ReviewDecisionPanel({ propertyId, status }: { propertyId: string; status: string }) {
  const router = useRouter();
  const [reason, setReason] = useState("");
  const [pending, setPending] = useState<"REJECTED" | "CHANGES_REQUESTED" | "APPROVED" | null>(null);

  async function handleDecision(decision: "APPROVED" | "REJECTED" | "CHANGES_REQUESTED") {
    if ((decision === "REJECTED" || decision === "CHANGES_REQUESTED") && !reason.trim()) {
      toast.error("A reason is required for this decision");
      return;
    }

    setPending(decision);
    const result = await reviewProperty(propertyId, decision, reason.trim() || undefined);
    setPending(null);

    if (!result.success) {
      toast.error(result.error);
      return;
    }

    toast.success(
      decision === "APPROVED"
        ? "Property approved"
        : decision === "REJECTED"
          ? "Property rejected"
          : "Changes requested",
    );
    router.push("/admin/properties");
    router.refresh();
  }

  if (!UNDER_REVIEW_STATUSES.includes(status)) {
    return (
      <div className="rounded-xl border border-border bg-card p-4 text-sm text-muted-foreground">
        This property is not currently awaiting review (status: {status}). Review decisions only apply while a
        submission is pending.
      </div>
    );
  }

  return (
    <div className="space-y-4 rounded-xl border border-border bg-card p-4">
      <div>
        <h2 className="font-display text-base font-bold">Review decision</h2>
        <p className="text-sm text-muted-foreground">
          This is a decision only — nothing about the submission can be edited from this page.
        </p>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="review-reason">Reason / message (required for reject or request changes)</Label>
        <Textarea
          id="review-reason"
          rows={4}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Explain what needs to change, or why this submission was rejected"
        />
      </div>

      <div className="flex flex-col gap-2">
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button disabled={pending !== null} className="gap-2">
              <CheckCircle2 className="h-4 w-4" />
              Approve property
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Approve this property?</AlertDialogTitle>
              <AlertDialogDescription>
                The submitted property information will become eligible for publication according to platform
                publishing rules.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={() => handleDecision("APPROVED")}>Approve</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        <Button
          variant="outline"
          disabled={pending !== null}
          onClick={() => handleDecision("CHANGES_REQUESTED")}
          className="gap-2"
        >
          <MessageSquareWarning className="h-4 w-4" />
          Request changes
        </Button>

        <Button
          variant="outline"
          disabled={pending !== null}
          onClick={() => handleDecision("REJECTED")}
          className="gap-2 text-destructive hover:text-destructive"
        >
          <XCircle className="h-4 w-4" />
          Reject property
        </Button>
      </div>
    </div>
  );
}
