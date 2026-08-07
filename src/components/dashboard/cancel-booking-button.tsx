"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import type { CancellationPolicyTier } from "@prisma/client";
import { Button } from "@/components/ui/button";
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
import { cancelBookingAction } from "@/actions/booking.actions";
import { CANCELLATION_POLICIES, computeRefund } from "@/lib/cancellation-policy";
import { formatCurrency } from "@/utils/currency";

interface CancelBookingButtonProps {
  bookingId: string;
  cancellationTier: CancellationPolicyTier;
  /** What was actually charged (payment.amount), not the nominal booking
   * total — matches the basis cancelBooking() uses server-side, so the
   * number shown here never overstates what the guest will get back. */
  amountCharged: number;
  currency: string;
  checkInDate: Date;
}

export function CancelBookingButton({
  bookingId,
  cancellationTier,
  amountCharged,
  currency,
  checkInDate,
}: CancelBookingButtonProps) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);

  const refund = useMemo(
    () => computeRefund(cancellationTier, amountCharged, checkInDate),
    [cancellationTier, amountCharged, checkInDate],
  );
  const policy = CANCELLATION_POLICIES[cancellationTier];

  async function handleConfirm() {
    setSubmitting(true);
    const result = await cancelBookingAction(bookingId);
    setSubmitting(false);

    if (!result.success) {
      toast.error(result.error);
      return;
    }
    toast.success("Booking cancelled");
    router.refresh();
  }

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="outline" size="sm">
          Cancel booking
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Cancel this booking?</AlertDialogTitle>
          <AlertDialogDescription>
            This can&apos;t be undone. {policy.label} cancellation policy: {policy.description}
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="rounded-lg border border-border bg-muted/40 p-3 text-sm">
          {refund.refundAmount > 0 ? (
            <p>
              You&apos;ll be refunded{" "}
              <span className="font-semibold">{formatCurrency(refund.refundAmount, currency)}</span> ({refund.refundPercent}%
              {refund.daysUntilCheckIn >= 0
                ? ` — ${refund.daysUntilCheckIn} day${refund.daysUntilCheckIn === 1 ? "" : "s"} before check-in`
                : ""}
              ).
            </p>
          ) : (
            <p>This booking isn&apos;t eligible for a refund based on the property&apos;s cancellation policy.</p>
          )}
        </div>

        <AlertDialogFooter>
          <AlertDialogCancel>Keep booking</AlertDialogCancel>
          <AlertDialogAction onClick={handleConfirm} disabled={submitting}>
            {submitting ? "Cancelling…" : "Yes, cancel"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
