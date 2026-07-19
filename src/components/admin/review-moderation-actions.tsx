"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { approveReview, rejectReview } from "@/actions/admin/review.actions";

export function ReviewModerationActions({ reviewId }: { reviewId: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handleApprove() {
    startTransition(async () => {
      await approveReview(reviewId);
      toast.success("Review approved");
      router.refresh();
    });
  }

  function handleReject() {
    startTransition(async () => {
      await rejectReview(reviewId);
      toast.success("Review rejected");
      router.refresh();
    });
  }

  return (
    <div className="flex gap-2">
      <Button size="sm" disabled={isPending} onClick={handleApprove}>
        Approve
      </Button>
      <Button size="sm" variant="outline" disabled={isPending} onClick={handleReject}>
        Reject
      </Button>
    </div>
  );
}
