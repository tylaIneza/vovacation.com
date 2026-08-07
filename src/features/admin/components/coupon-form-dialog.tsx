"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { createCoupon, updateCoupon } from "@/actions/admin/coupon.actions";
import { couponSchema, type CouponInput } from "@/features/admin/schemas-content";

interface CouponFormDialogProps {
  couponId?: string;
  defaultValues?: Partial<CouponInput>;
  trigger: React.ReactNode;
}

const EMPTY_DEFAULTS: CouponInput = {
  code: "",
  discountType: "PERCENTAGE",
  value: 10,
  minSpend: undefined,
  maxDiscount: undefined,
  expiryDate: "",
  active: true,
};

export function CouponFormDialog({ couponId, defaultValues, trigger }: CouponFormDialogProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<CouponInput>({
    resolver: zodResolver(couponSchema),
    defaultValues: { ...EMPTY_DEFAULTS, ...defaultValues },
  });

  async function onSubmit(values: CouponInput) {
    setSubmitting(true);
    const result = couponId ? await updateCoupon(couponId, values) : await createCoupon(values);
    setSubmitting(false);

    if (!result.success) {
      toast.error(result.error);
      return;
    }
    toast.success(couponId ? "Coupon updated" : "Coupon created");
    setOpen(false);
    router.refresh();
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{couponId ? "Edit deal" : "New deal"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="coupon-code">Code</Label>
            <Input
              id="coupon-code"
              {...register("code")}
              placeholder="WELCOME10"
              className="uppercase"
              onInput={(e) => {
                e.currentTarget.value = e.currentTarget.value.toUpperCase();
              }}
            />
            {errors.code ? <p className="text-sm text-destructive">{errors.code.message}</p> : null}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Discount type</Label>
              <Controller
                control={control}
                name="discountType"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="PERCENTAGE">Percentage</SelectItem>
                      <SelectItem value="FIXED">Fixed amount</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="coupon-value">Value</Label>
              <Input
                id="coupon-value"
                type="number"
                step="0.01"
                min={0}
                {...register("value", { valueAsNumber: true })}
              />
              {errors.value ? <p className="text-sm text-destructive">{errors.value.message}</p> : null}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="coupon-min-spend">Minimum spend (optional)</Label>
              <Input
                id="coupon-min-spend"
                type="number"
                step="0.01"
                min={0}
                placeholder="No minimum"
                {...register("minSpend", { valueAsNumber: true, setValueAs: (v) => (v === "" ? undefined : Number(v)) })}
              />
              {errors.minSpend ? <p className="text-sm text-destructive">{errors.minSpend.message}</p> : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="coupon-max-discount">Max discount (optional)</Label>
              <Input
                id="coupon-max-discount"
                type="number"
                step="0.01"
                min={0}
                placeholder="No cap"
                {...register("maxDiscount", { valueAsNumber: true, setValueAs: (v) => (v === "" ? undefined : Number(v)) })}
              />
              {errors.maxDiscount ? <p className="text-sm text-destructive">{errors.maxDiscount.message}</p> : null}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="coupon-expiry">Expiry date (optional)</Label>
            <Input id="coupon-expiry" type="date" {...register("expiryDate")} />
          </div>

          <div className="flex items-center justify-between">
            <Label htmlFor="coupon-active">Active</Label>
            <Controller
              control={control}
              name="active"
              render={({ field }) => (
                <Switch id="coupon-active" checked={field.value} onCheckedChange={field.onChange} />
              )}
            />
          </div>

          <DialogFooter>
            <Button type="submit" className="gap-2" disabled={submitting}>
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {submitting ? "Saving…" : couponId ? "Save changes" : "Create deal"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
