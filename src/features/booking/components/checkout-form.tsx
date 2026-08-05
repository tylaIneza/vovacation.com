"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { createBooking } from "@/actions/booking.actions";
import { applyCouponCode } from "@/actions/coupon.actions";
import { checkoutSchema, type CheckoutInput } from "@/features/booking/schemas";
import { computeBookingPrice, computeSubtotal } from "@/lib/pricing";
import { formatCurrency } from "@/utils/currency";
import { formatDateRange } from "@/utils/date";

interface CheckoutFormProps {
  room: { id: string; name: string; pricePerNight: number; currency: string; image: string | null };
  property: { name: string; cityName: string; countryName: string };
  checkIn: string;
  checkOut: string;
  nights: number;
  adults: number;
  childrenCount: number;
  guestName: string;
  guestEmail: string;
}

export function CheckoutForm({
  room,
  property,
  checkIn,
  checkOut,
  nights,
  adults,
  childrenCount,
  guestName,
  guestEmail,
}: CheckoutFormProps) {
  const [submitting, setSubmitting] = useState(false);
  const [couponInput, setCouponInput] = useState("");
  const [applyingCoupon, setApplyingCoupon] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discountAmount: number } | null>(null);

  const subtotal = computeSubtotal(room.pricePerNight, nights);
  // Pure, server-mirrored math — purely for display. The actual charge is
  // always computed by createBooking() on the server, which never trusts
  // this value; see the discount re-validation there.
  const price = useMemo(
    () => computeBookingPrice(room.pricePerNight, nights, appliedCoupon?.discountAmount ?? 0),
    [room.pricePerNight, nights, appliedCoupon],
  );

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<CheckoutInput>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      roomId: room.id,
      checkIn,
      checkOut,
      adults,
      children: childrenCount,
      phone: "",
      nationality: "",
      couponCode: undefined,
    },
  });

  async function handleApplyCoupon() {
    if (!couponInput.trim()) return;
    setApplyingCoupon(true);
    const result = await applyCouponCode(couponInput.trim(), subtotal);
    setApplyingCoupon(false);

    if (!result.success) {
      toast.error(result.error);
      return;
    }

    setAppliedCoupon({ code: result.code, discountAmount: result.discountAmount });
    setValue("couponCode", result.code);
    toast.success(`Coupon ${result.code} applied — you saved ${formatCurrency(result.discountAmount, room.currency)}`);
  }

  function handleRemoveCoupon() {
    setAppliedCoupon(null);
    setCouponInput("");
    setValue("couponCode", undefined);
  }

  async function onSubmit(values: CheckoutInput) {
    setSubmitting(true);
    const result = await createBooking(values);

    if (!result.success || !result.url) {
      setSubmitting(false);
      toast.error(result.error ?? "Something went wrong. Please try again.");
      return;
    }

    window.location.assign(result.url);
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_360px]">
      <div className="space-y-6 rounded-xl border border-border p-6">
        <div>
          <h2 className="font-display text-lg font-semibold">Guest details</h2>
          <p className="text-sm text-muted-foreground">Contact information for this booking.</p>
        </div>

        <input type="hidden" {...register("roomId")} />
        <input type="hidden" {...register("checkIn")} />
        <input type="hidden" {...register("checkOut")} />
        <input type="hidden" {...register("adults", { valueAsNumber: true })} />
        <input type="hidden" {...register("children", { valueAsNumber: true })} />
        <input type="hidden" {...register("couponCode")} />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>Full name</Label>
            <Input value={guestName} disabled readOnly />
          </div>
          <div className="space-y-1.5">
            <Label>Email</Label>
            <Input value={guestEmail} disabled readOnly />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="phone">Phone</Label>
            <Input id="phone" type="tel" {...register("phone")} />
            {errors.phone ? <p className="text-sm text-destructive">{errors.phone.message}</p> : null}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="nationality">Country</Label>
            <Input id="nationality" {...register("nationality")} />
            {errors.nationality ? (
              <p className="text-sm text-destructive">{errors.nationality.message}</p>
            ) : null}
          </div>
        </div>

        <Separator />

        <Button type="submit" size="lg" className="w-full" disabled={submitting}>
          {submitting ? "Redirecting to payment…" : `Pay ${formatCurrency(price.grandTotal, room.currency)}`}
        </Button>
        <p className="text-center text-xs text-muted-foreground">
          You&apos;ll be redirected to Stripe to complete payment securely.
        </p>
      </div>

      <div className="h-fit space-y-4 rounded-xl border border-border p-6">
        <div className="flex gap-3">
          <div className="relative h-16 w-20 shrink-0 overflow-hidden rounded-lg bg-muted">
            {room.image ? (
              <Image src={room.image} alt={property.name} fill sizes="80px" className="object-cover" />
            ) : (
              <div className="h-full w-full bg-gradient-to-br from-primary-200 to-green-200" />
            )}
          </div>
          <div>
            <p className="font-medium leading-snug">{property.name}</p>
            <p className="text-sm text-muted-foreground">
              {property.cityName}, {property.countryName}
            </p>
            <p className="text-sm text-muted-foreground">{room.name}</p>
          </div>
        </div>

        <Separator />

        <dl className="space-y-2 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Dates</dt>
            <dd>{formatDateRange(new Date(checkIn), new Date(checkOut))}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Guests</dt>
            <dd>
              {adults + childrenCount} guest{adults + childrenCount === 1 ? "" : "s"}
            </dd>
          </div>
        </dl>

        <Separator />

        <div className="space-y-1.5">
          <Label htmlFor="coupon">Coupon code</Label>
          {appliedCoupon ? (
            <div className="flex items-center justify-between rounded-md border border-border bg-muted/40 px-3 py-2 text-sm">
              <span className="font-medium">{appliedCoupon.code} applied</span>
              <button
                type="button"
                onClick={handleRemoveCoupon}
                aria-label="Remove coupon"
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="flex gap-2">
              <Input
                id="coupon"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                placeholder="Enter code"
                className="uppercase"
              />
              <Button type="button" variant="outline" disabled={applyingCoupon} onClick={handleApplyCoupon}>
                {applyingCoupon ? "Checking…" : "Apply"}
              </Button>
            </div>
          )}
        </div>

        <Separator />

        <dl className="space-y-2 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted-foreground">
              {formatCurrency(room.pricePerNight, room.currency)} × {nights} night
              {nights === 1 ? "" : "s"}
            </dt>
            <dd>{formatCurrency(price.subtotal, room.currency)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Taxes</dt>
            <dd>{formatCurrency(price.taxAmount, room.currency)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Service fee</dt>
            <dd>{formatCurrency(price.serviceFee, room.currency)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Cleaning fee</dt>
            <dd>{formatCurrency(price.cleaningFee, room.currency)}</dd>
          </div>
          {price.discountAmount > 0 ? (
            <div className="flex justify-between text-primary-600">
              <dt>Discount ({appliedCoupon?.code})</dt>
              <dd>−{formatCurrency(price.discountAmount, room.currency)}</dd>
            </div>
          ) : null}
        </dl>

        <Separator />

        <div className="flex justify-between font-semibold">
          <span>Total</span>
          <span>{formatCurrency(price.grandTotal, room.currency)}</span>
        </div>
      </div>
    </form>
  );
}
