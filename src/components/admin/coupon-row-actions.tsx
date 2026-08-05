"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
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
import { CouponFormDialog } from "@/features/admin/components/coupon-form-dialog";
import { deleteCoupon } from "@/actions/admin/coupon.actions";
import type { AdminCoupon } from "@/services/admin/coupon.service";

// Prisma's Decimal isn't a plain object, so it can't cross the
// Server -> Client Component boundary — the caller converts it to a number.
type SerializableCoupon = Omit<AdminCoupon, "value" | "minSpend" | "maxDiscount"> & {
  value: number;
  minSpend: number | null;
  maxDiscount: number | null;
};

export function CouponRowActions({ coupon }: { coupon: SerializableCoupon }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handleDelete() {
    startTransition(async () => {
      await deleteCoupon(coupon.id);
      toast.success("Code deleted");
      router.refresh();
    });
  }

  return (
    <div className="flex justify-end gap-2">
      <CouponFormDialog
        couponId={coupon.id}
        defaultValues={{
          code: coupon.code,
          discountType: coupon.discountType,
          value: coupon.value,
          minSpend: coupon.minSpend ?? undefined,
          maxDiscount: coupon.maxDiscount ?? undefined,
          expiryDate: coupon.expiryDate ? coupon.expiryDate.toISOString().slice(0, 10) : "",
          active: coupon.active,
        }}
        trigger={
          <Button variant="outline" size="sm">
            Edit
          </Button>
        }
      />
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button variant="outline" size="sm" disabled={isPending}>
            Delete
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this code?</AlertDialogTitle>
            <AlertDialogDescription>The code will stop working immediately.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
