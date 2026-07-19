"use client";

import { useState } from "react";
import Image from "next/image";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { createBooking } from "@/actions/booking.actions";
import { checkoutSchema, type CheckoutInput } from "@/features/booking/schemas";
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
  const total = room.pricePerNight * nights;

  const {
    register,
    handleSubmit,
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
    },
  });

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
          {submitting ? "Redirecting to payment…" : `Pay ${formatCurrency(total, room.currency)}`}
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
          <div className="flex justify-between">
            <dt className="text-muted-foreground">
              {formatCurrency(room.pricePerNight, room.currency)} × {nights} night
              {nights === 1 ? "" : "s"}
            </dt>
            <dd>{formatCurrency(total, room.currency)}</dd>
          </div>
        </dl>

        <Separator />

        <div className="flex justify-between font-semibold">
          <span>Total</span>
          <span>{formatCurrency(total, room.currency)}</span>
        </div>
      </div>
    </form>
  );
}
