"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { MoreHorizontal } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
import { reviewProperty, toggleFeatured, deleteProperty } from "@/actions/admin/property.actions";
import type { PropertyStatus } from "@prisma/client";

type Decision = "APPROVED" | "REJECTED" | "CHANGES_REQUESTED" | "SUSPENDED" | "ARCHIVED";

// Only offer decisions that are actually valid from the property's current
// status — reviewProperty re-validates server-side regardless, this is just
// so the menu doesn't dangle dead-end options in front of the admin.
function availableDecisions(status: PropertyStatus): Decision[] {
  if (status === "SUBMITTED" || status === "PENDING") {
    return ["APPROVED", "REJECTED", "CHANGES_REQUESTED"];
  }
  if (status === "APPROVED") return ["SUSPENDED", "ARCHIVED"];
  if (status === "ARCHIVED") return [];
  return ["ARCHIVED"];
}

const DECISION_LABELS: Record<Decision, string> = {
  APPROVED: "Approve",
  REJECTED: "Reject",
  CHANGES_REQUESTED: "Request changes",
  SUSPENDED: "Suspend",
  ARCHIVED: "Archive",
};

const REASON_REQUIRED: Decision[] = ["REJECTED", "CHANGES_REQUESTED"];

export function PropertyRowActions({
  propertyId,
  featured,
  status,
}: {
  propertyId: string;
  featured: boolean;
  status: PropertyStatus;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [reasonDialogDecision, setReasonDialogDecision] = useState<Decision | null>(null);
  const [reason, setReason] = useState("");

  function submitDecision(decision: Decision, reasonText?: string) {
    startTransition(async () => {
      const result = await reviewProperty(propertyId, decision, reasonText);
      if (!result.success) toast.error(result.error);
      else {
        toast.success(`Marked as ${decision.toLowerCase()}`);
        setReasonDialogDecision(null);
        setReason("");
        router.refresh();
      }
    });
  }

  function handleDecision(decision: Decision) {
    if (REASON_REQUIRED.includes(decision)) {
      setReasonDialogDecision(decision);
      return;
    }
    submitDecision(decision);
  }

  function handleFeatured(value: boolean) {
    startTransition(async () => {
      await toggleFeatured(propertyId, value);
      router.refresh();
    });
  }

  function handleDelete() {
    startTransition(async () => {
      await deleteProperty(propertyId);
      toast.success("Property deleted");
      router.refresh();
    });
  }

  const decisions = availableDecisions(status);

  return (
    <div className="flex items-center gap-2">
      <Button variant="outline" size="sm" asChild>
        <Link href={`/admin/properties/${propertyId}/review`}>Review</Link>
      </Button>
      <Switch checked={featured} onCheckedChange={handleFeatured} disabled={isPending} aria-label="Featured" />
      {decisions.length > 0 ? (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" disabled={isPending} aria-label="More actions">
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {decisions.map((decision) => (
              <DropdownMenuItem key={decision} onSelect={() => handleDecision(decision)}>
                {DECISION_LABELS[decision]}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button variant="outline" size="sm" disabled={isPending}>
            Delete
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this property?</AlertDialogTitle>
            <AlertDialogDescription>
              It will be hidden from search and booking immediately. This can be restored from the
              database if needed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={reasonDialogDecision !== null}
        onOpenChange={(open) => {
          if (!open) {
            setReasonDialogDecision(null);
            setReason("");
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {reasonDialogDecision ? DECISION_LABELS[reasonDialogDecision] : ""} this property?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Tell the owner what needs to change — they&apos;ll see this reason and can resubmit.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <Textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Reason (required)"
            rows={4}
          />
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={!reason.trim() || isPending}
              onClick={(e) => {
                e.preventDefault();
                if (reasonDialogDecision) submitDecision(reasonDialogDecision, reason);
              }}
            >
              Confirm
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
