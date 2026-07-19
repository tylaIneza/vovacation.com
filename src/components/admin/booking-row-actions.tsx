"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import { updateBookingStatusAdmin, refundBookingAdmin } from "@/actions/admin/booking.actions";
import type { BookingStatus } from "@prisma/client";

const STATUS_OPTIONS: BookingStatus[] = ["PENDING", "CONFIRMED", "CANCELLED", "COMPLETED", "REFUNDED"];

export function BookingRowActions({
  bookingId,
  status,
  canRefund,
}: {
  bookingId: string;
  status: BookingStatus;
  canRefund: boolean;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handleStatusChange(value: string) {
    startTransition(async () => {
      await updateBookingStatusAdmin(bookingId, value as BookingStatus);
      router.refresh();
    });
  }

  function handleRefund() {
    startTransition(async () => {
      const result = await refundBookingAdmin(bookingId);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success("Booking refunded");
      router.refresh();
    });
  }

  return (
    <div className="flex items-center justify-end gap-2">
      <Select value={status} onValueChange={handleStatusChange} disabled={isPending}>
        <SelectTrigger className="h-8 w-36">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {STATUS_OPTIONS.map((option) => (
            <SelectItem key={option} value={option}>
              {option}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {canRefund ? (
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="outline" size="sm" disabled={isPending}>
              Refund
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Refund this booking?</AlertDialogTitle>
              <AlertDialogDescription>
                This issues a full refund via Stripe and marks the booking as refunded.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handleRefund}>Refund</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      ) : null}
    </div>
  );
}
