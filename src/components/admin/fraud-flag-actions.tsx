"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { reviewFraudFlagAction } from "@/actions/admin/fraud.actions";

export function FraudFlagActions({ flagId }: { flagId: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handle(status: "REVIEWED" | "DISMISSED") {
    startTransition(async () => {
      const result = await reviewFraudFlagAction(flagId, status);
      if (!result.success) {
        toast.error("Couldn't update this flag");
        return;
      }
      toast.success(status === "DISMISSED" ? "Flag dismissed" : "Marked reviewed");
      router.refresh();
    });
  }

  return (
    <div className="flex justify-end gap-2">
      <Button variant="outline" size="sm" disabled={isPending} onClick={() => handle("REVIEWED")}>
        Mark reviewed
      </Button>
      <Button variant="ghost" size="sm" disabled={isPending} onClick={() => handle("DISMISSED")}>
        Dismiss
      </Button>
    </div>
  );
}
