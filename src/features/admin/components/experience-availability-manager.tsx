"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, Controller } from "react-hook-form";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { setExperienceAvailability } from "@/actions/admin/experience.actions";

interface Slot {
  date: Date;
  timeSlot: string;
  maxParticipants: number;
  isBlocked: boolean;
}

interface AvailabilityFormValues {
  startDate: string;
  endDate: string;
  timeSlot: string;
  maxParticipants: number;
  isBlocked: boolean;
}

export function ExperienceAvailabilityManager({
  experienceId,
  defaultCapacity,
  slots,
}: {
  experienceId: string;
  defaultCapacity: number;
  slots: Slot[];
}) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const { register, handleSubmit, control } = useForm<AvailabilityFormValues>({
    defaultValues: { timeSlot: "09:00", maxParticipants: defaultCapacity, isBlocked: false },
  });

  const futureSlots = slots
    .filter((s) => new Date(s.date) >= new Date(new Date().setHours(0, 0, 0, 0)))
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  async function onSubmit(values: AvailabilityFormValues) {
    setSubmitting(true);
    const result = await setExperienceAvailability({
      experienceId,
      startDate: values.startDate,
      endDate: values.endDate,
      timeSlot: values.timeSlot,
      maxParticipants: Number(values.maxParticipants),
      isBlocked: values.isBlocked,
    });
    setSubmitting(false);

    if (!result.success) {
      toast.error(result.error);
      return;
    }
    toast.success("Availability updated");
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 gap-4 sm:grid-cols-6 sm:items-end">
        <div className="space-y-1.5">
          <Label htmlFor="exp-avail-start">From</Label>
          <Input id="exp-avail-start" type="date" {...register("startDate", { required: true })} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="exp-avail-end">To</Label>
          <Input id="exp-avail-end" type="date" {...register("endDate", { required: true })} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="exp-avail-time">Time slot</Label>
          <Input id="exp-avail-time" type="time" {...register("timeSlot", { required: true })} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="exp-avail-capacity">Capacity</Label>
          <Input
            id="exp-avail-capacity"
            type="number"
            min={1}
            {...register("maxParticipants", { valueAsNumber: true })}
          />
        </div>
        <div className="flex items-center justify-between gap-2 sm:col-span-1">
          <Label htmlFor="exp-avail-blocked">Blocked</Label>
          <Controller
            control={control}
            name="isBlocked"
            render={({ field }) => (
              <Switch id="exp-avail-blocked" checked={field.value} onCheckedChange={field.onChange} />
            )}
          />
        </div>
        <Button type="submit" disabled={submitting} className="gap-2 sm:col-span-1">
          {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {submitting ? "Saving…" : "Save"}
        </Button>
      </form>

      <div className="text-xs text-muted-foreground">
        {futureSlots.length === 0
          ? "No upcoming availability set for this experience yet."
          : `${futureSlots.length} upcoming slot${futureSlots.length === 1 ? "" : "s"} configured, next: ${new Date(futureSlots[0].date).toLocaleDateString()} at ${futureSlots[0].timeSlot}`}
      </div>
    </div>
  );
}
