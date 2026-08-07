"use client";

import { useState } from "react";
import Image from "next/image";
import { format } from "date-fns";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { createExperienceBooking } from "@/actions/experience-booking.actions";
import { experienceCheckoutSchema, type ExperienceCheckoutInput } from "@/features/experiences/schemas";
import { formatCurrency } from "@/utils/currency";

interface ExperienceCheckoutFormProps {
  experience: { id: string; title: string; slug: string; pricePerPerson: number; currency: string; image: string | null };
  availabilityId: string;
  date: string;
  timeSlot: string;
  participants: number;
  guestName: string;
  guestEmail: string;
}

export function ExperienceCheckoutForm({
  experience,
  availabilityId,
  date,
  timeSlot,
  participants,
  guestName,
  guestEmail,
}: ExperienceCheckoutFormProps) {
  const [submitting, setSubmitting] = useState(false);
  const total = experience.pricePerPerson * participants;

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ExperienceCheckoutInput>({
    resolver: zodResolver(experienceCheckoutSchema),
    defaultValues: {
      experienceId: experience.id,
      availabilityId,
      participants,
      phone: "",
      nationality: "",
    },
  });

  async function onSubmit(values: ExperienceCheckoutInput) {
    setSubmitting(true);
    const result = await createExperienceBooking(values);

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

        <input type="hidden" {...register("experienceId")} />
        <input type="hidden" {...register("availabilityId")} />
        <input type="hidden" {...register("participants", { valueAsNumber: true })} />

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
          {submitting ? "Redirecting to payment…" : `Pay ${formatCurrency(total, experience.currency)}`}
        </Button>
        <p className="text-center text-xs text-muted-foreground">
          You&apos;ll be redirected to Stripe to complete payment securely.
        </p>
      </div>

      <div className="h-fit space-y-4 rounded-xl border border-border p-6">
        <div className="flex gap-3">
          <div className="relative h-16 w-20 shrink-0 overflow-hidden rounded-lg bg-muted">
            {experience.image ? (
              <Image src={experience.image} alt={experience.title} fill sizes="80px" className="object-cover" />
            ) : (
              <div className="h-full w-full bg-gradient-to-br from-primary-200 to-gold-200" />
            )}
          </div>
          <div>
            <p className="font-medium leading-snug">{experience.title}</p>
            <p className="text-sm text-muted-foreground">
              {format(new Date(date), "MMM d, yyyy")} at {timeSlot}
            </p>
          </div>
        </div>

        <Separator />

        <dl className="space-y-2 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Participants</dt>
            <dd>{participants}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted-foreground">
              {formatCurrency(experience.pricePerPerson, experience.currency)} × {participants}
            </dt>
            <dd>{formatCurrency(total, experience.currency)}</dd>
          </div>
        </dl>

        <Separator />

        <div className="flex justify-between font-semibold">
          <span>Total</span>
          <span>{formatCurrency(total, experience.currency)}</span>
        </div>
      </div>
    </form>
  );
}
