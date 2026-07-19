"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { updateMyPropertyPolicies } from "@/actions/partner/property.actions";

interface PoliciesFormValues {
  checkInTime: string;
  checkOutTime: string;
  cancellationPolicy: string;
  paymentPolicy: string;
}

export function PoliciesForm({
  propertyId,
  defaultValues,
}: {
  propertyId: string;
  defaultValues: Partial<PoliciesFormValues>;
}) {
  const [submitting, setSubmitting] = useState(false);
  const { register, handleSubmit } = useForm<PoliciesFormValues>({ defaultValues });

  async function onSubmit(values: PoliciesFormValues) {
    setSubmitting(true);
    const result = await updateMyPropertyPolicies(propertyId, values);
    setSubmitting(false);
    if (!result.success) {
      toast.error("Couldn't save policies");
      return;
    }
    toast.success("Policies saved");
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="checkInTime">Check-in time</Label>
          <Input id="checkInTime" type="time" {...register("checkInTime")} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="checkOutTime">Check-out time</Label>
          <Input id="checkOutTime" type="time" {...register("checkOutTime")} />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="cancellationPolicy">Cancellation policy</Label>
        <Textarea id="cancellationPolicy" rows={3} {...register("cancellationPolicy")} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="paymentPolicy">Payment policy</Label>
        <Textarea id="paymentPolicy" rows={3} {...register("paymentPolicy")} />
      </div>
      <Button type="submit" disabled={submitting}>
        {submitting ? "Saving…" : "Save policies"}
      </Button>
    </form>
  );
}
