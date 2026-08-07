"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { createBooking } from "@/actions/booking.actions";
import { applyCouponCode } from "@/actions/coupon.actions";
import { applyGiftCardCode } from "@/actions/gift-card.actions";
import { checkoutSchema, type CheckoutInput } from "@/features/booking/schemas";
import { computeBookingPrice, computeSubtotal } from "@/lib/pricing";
import { maxRedeemablePoints, pointsToDollars, LOYALTY_MIN_REDEEMABLE_POINTS } from "@/lib/loyalty";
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
  loyaltyBalance: number;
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
  loyaltyBalance,
}: CheckoutFormProps) {
  const [submitting, setSubmitting] = useState(false);
  const [couponInput, setCouponInput] = useState("");
  const [applyingCoupon, setApplyingCoupon] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discountAmount: number } | null>(null);
  const [giftCardInput, setGiftCardInput] = useState("");
  const [applyingGiftCard, setApplyingGiftCard] = useState(false);
  const [appliedGiftCard, setAppliedGiftCard] = useState<{ code: string; balance: number } | null>(null);
  const [redeemPoints, setRedeemPoints] = useState(false);

  const subtotal = computeSubtotal(room.pricePerNight, nights);
  // Pure, server-mirrored math — purely for display. The actual charge is
  // always computed by createBooking() on the server, which never trusts
  // any of this; see the discount/credit re-validation there.
  const price = useMemo(
    () => computeBookingPrice(room.pricePerNight, nights, appliedCoupon?.discountAmount ?? 0),
    [room.pricePerNight, nights, appliedCoupon],
  );

  const redeemablePoints = maxRedeemablePoints(loyaltyBalance);
  const loyaltyPointsToRedeem = redeemPoints ? redeemablePoints : 0;

  const afterCoupon = price.grandTotal;
  const giftCardApplied = appliedGiftCard ? Math.min(appliedGiftCard.balance, afterCoupon) : 0;
  const afterGiftCard = Math.round((afterCoupon - giftCardApplied) * 100) / 100;
  const loyaltyDiscount = Math.min(pointsToDollars(loyaltyPointsToRedeem), afterGiftCard);
  const finalTotal = Math.max(0, Math.round((afterGiftCard - loyaltyDiscount) * 100) / 100);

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
      giftCardCode: undefined,
      loyaltyPointsToRedeem: 0,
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

  async function handleApplyGiftCard() {
    if (!giftCardInput.trim()) return;
    setApplyingGiftCard(true);
    const result = await applyGiftCardCode(giftCardInput.trim(), room.currency);
    setApplyingGiftCard(false);

    if (!result.success) {
      toast.error(result.error);
      return;
    }

    setAppliedGiftCard({ code: result.giftCard.code, balance: result.giftCard.balance });
    setValue("giftCardCode", result.giftCard.code);
    toast.success(`Gift card applied — ${formatCurrency(result.giftCard.balance, room.currency)} available`);
  }

  function handleRemoveGiftCard() {
    setAppliedGiftCard(null);
    setGiftCardInput("");
    setValue("giftCardCode", undefined);
  }

  function handleToggleRedeemPoints(checked: boolean) {
    setRedeemPoints(checked);
    setValue("loyaltyPointsToRedeem", checked ? redeemablePoints : 0);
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
        <input type="hidden" {...register("giftCardCode")} />
        <input type="hidden" {...register("loyaltyPointsToRedeem", { valueAsNumber: true })} />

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

        <Button type="submit" size="lg" className="w-full gap-2" disabled={submitting}>
          {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {submitting
            ? "Redirecting to payment…"
            : finalTotal <= 0
              ? "Confirm booking"
              : `Pay ${formatCurrency(finalTotal, room.currency)}`}
        </Button>
        <p className="text-center text-xs text-muted-foreground">
          {finalTotal <= 0
            ? "Fully covered by your gift card and loyalty credit — no payment needed."
            : "You'll be redirected to Stripe to complete payment securely."}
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
                onKeyDown={(e) => {
                  // This input lives inside the outer checkout <form> — an
                  // unhandled Enter here would submit (and charge) the
                  // whole booking instead of just applying the code.
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleApplyCoupon();
                  }
                }}
                placeholder="Enter code"
                className="uppercase"
              />
              <Button
                type="button"
                variant="outline"
                className="gap-1.5"
                disabled={applyingCoupon}
                onClick={handleApplyCoupon}
              >
                {applyingCoupon ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                {applyingCoupon ? "Checking…" : "Apply"}
              </Button>
            </div>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="giftCard">Gift card code</Label>
          {appliedGiftCard ? (
            <div className="flex items-center justify-between rounded-md border border-border bg-muted/40 px-3 py-2 text-sm">
              <span className="font-medium">
                {appliedGiftCard.code} — {formatCurrency(appliedGiftCard.balance, room.currency)} available
              </span>
              <button
                type="button"
                onClick={handleRemoveGiftCard}
                aria-label="Remove gift card"
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="flex gap-2">
              <Input
                id="giftCard"
                value={giftCardInput}
                onChange={(e) => setGiftCardInput(e.target.value.toUpperCase())}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleApplyGiftCard();
                  }
                }}
                placeholder="GIFT-XXXX-XXXX"
                className="uppercase"
              />
              <Button
                type="button"
                variant="outline"
                className="gap-1.5"
                disabled={applyingGiftCard}
                onClick={handleApplyGiftCard}
              >
                {applyingGiftCard ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                {applyingGiftCard ? "Checking…" : "Apply"}
              </Button>
            </div>
          )}
        </div>

        {loyaltyBalance >= LOYALTY_MIN_REDEEMABLE_POINTS ? (
          <label className="flex items-center gap-2 rounded-md border border-border p-3 text-sm">
            <Checkbox checked={redeemPoints} onCheckedChange={(v) => handleToggleRedeemPoints(v === true)} />
            Use {redeemablePoints.toLocaleString()} points ({formatCurrency(pointsToDollars(redeemablePoints), room.currency)} credit)
          </label>
        ) : null}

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
          {giftCardApplied > 0 ? (
            <div className="flex justify-between text-primary-600">
              <dt>Gift card</dt>
              <dd>−{formatCurrency(giftCardApplied, room.currency)}</dd>
            </div>
          ) : null}
          {loyaltyDiscount > 0 ? (
            <div className="flex justify-between text-primary-600">
              <dt>Loyalty points</dt>
              <dd>−{formatCurrency(loyaltyDiscount, room.currency)}</dd>
            </div>
          ) : null}
        </dl>

        <Separator />

        <div className="flex justify-between font-semibold">
          <span>Total</span>
          <span>{formatCurrency(finalTotal, room.currency)}</span>
        </div>
      </div>
    </form>
  );
}
