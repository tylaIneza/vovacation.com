"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { AlertTriangle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { submitMyPropertyForReview } from "@/actions/partner/property.actions";

interface SubmitForReviewPanelProps {
  propertyId: string;
  status: string;
  rejectionReason: string | null;
}

const RESUBMITTABLE: string[] = ["DRAFT", "CHANGES_REQUESTED", "REJECTED"];

export function SubmitForReviewPanel({ propertyId, status, rejectionReason }: SubmitForReviewPanelProps) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit() {
    setSubmitting(true);
    const result = await submitMyPropertyForReview(propertyId);
    setSubmitting(false);
    if (!result.success) {
      toast.error(result.error);
      return;
    }
    toast.success("Submitted for review");
    router.refresh();
  }

  if (status === "SUBMITTED" || status === "PENDING") {
    return (
      <div className="rounded-xl border border-border bg-card p-4 text-sm text-muted-foreground">
        This property is awaiting Super Admin review.
      </div>
    );
  }

  if (status === "APPROVED") {
    return (
      <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800">
        This property is approved and live for booking.
      </div>
    );
  }

  if (status === "SUSPENDED" || status === "ARCHIVED") {
    return (
      <div className="rounded-xl border border-border bg-card p-4 text-sm text-muted-foreground">
        This property is {status.toLowerCase()} and not visible to guests.
      </div>
    );
  }

  return (
    <div className="space-y-3 rounded-xl border border-border bg-card p-4">
      {(status === "CHANGES_REQUESTED" || status === "REJECTED") && rejectionReason ? (
        <div className="flex gap-2 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p className="font-medium">{status === "REJECTED" ? "Rejected" : "Changes requested"}</p>
            <p>{rejectionReason}</p>
          </div>
        </div>
      ) : null}
      <p className="text-sm text-muted-foreground">
        Once your details, photos, amenities, rooms, and availability are ready, submit this
        property for Super Admin review.
      </p>
      <Button
        onClick={handleSubmit}
        disabled={submitting || !RESUBMITTABLE.includes(status)}
        className="gap-2"
      >
        {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
        {submitting ? "Submitting…" : status === "DRAFT" ? "Submit for review" : "Resubmit for review"}
      </Button>
    </div>
  );
}
