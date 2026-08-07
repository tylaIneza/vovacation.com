"use client";

import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import type { CancellationPolicyTier } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { updateMyPropertyPolicies } from "@/actions/partner/property.actions";
import { CANCELLATION_POLICIES } from "@/lib/cancellation-policy";

interface PoliciesFormValues {
  checkInTime: string;
  checkOutTime: string;
  cancellationTier: CancellationPolicyTier;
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
  const { register, handleSubmit, control } = useForm<PoliciesFormValues>({ defaultValues });
  const selectedTier = useWatch({ control, name: "cancellationTier" });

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
        <Label>Cancellation policy</Label>
        <Controller
          control={control}
          name="cancellationTier"
          render={({ field }) => (
            <Select value={field.value} onValueChange={field.onChange}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(CANCELLATION_POLICIES) as CancellationPolicyTier[]).map((tier) => (
                  <SelectItem key={tier} value={tier}>
                    {CANCELLATION_POLICIES[tier].label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
        <p className="text-xs text-muted-foreground">
          {selectedTier ? CANCELLATION_POLICIES[selectedTier].description : null}
        </p>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="cancellationPolicy">Additional cancellation notes (shown to guests)</Label>
        <Textarea id="cancellationPolicy" rows={3} {...register("cancellationPolicy")} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="paymentPolicy">Payment policy</Label>
        <Textarea id="paymentPolicy" rows={3} {...register("paymentPolicy")} />
      </div>
      <Button type="submit" className="gap-2" disabled={submitting}>
        {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
        {submitting ? "Saving…" : "Save policies"}
      </Button>
    </form>
  );
}
