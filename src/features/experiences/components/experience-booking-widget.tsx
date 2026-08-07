"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarX, Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { EmptyState } from "@/components/ui/empty-state";
import { formatCurrency } from "@/utils/currency";

interface Slot {
  id: string;
  date: string;
  timeSlot: string;
  maxParticipants: number;
}

export function ExperienceBookingWidget({
  experienceId,
  slug,
  pricePerPerson,
  currency,
  slots,
}: {
  experienceId: string;
  slug: string;
  pricePerPerson: number;
  currency: string;
  slots: Slot[];
}) {
  const router = useRouter();
  const [availabilityId, setAvailabilityId] = useState(slots[0]?.id ?? "");
  const [participants, setParticipants] = useState(1);

  const selectedSlot = slots.find((s) => s.id === availabilityId);
  const maxParticipants = selectedSlot?.maxParticipants ?? 1;
  const total = pricePerPerson * participants;

  const slotLabel = useMemo(
    () => (slot: Slot) => `${new Date(slot.date).toLocaleDateString()} at ${slot.timeSlot}`,
    [],
  );

  if (slots.length === 0) {
    return (
      <EmptyState
        icon={CalendarX}
        title="No upcoming availability"
        description="Check back soon for new dates."
      />
    );
  }

  function handleBook() {
    router.push(
      `/experiences/checkout?experienceId=${experienceId}&availabilityId=${availabilityId}&participants=${participants}&slug=${slug}`,
    );
  }

  return (
    <div className="h-fit space-y-4 rounded-xl border border-border p-6">
      <p className="font-display text-lg font-semibold">
        {formatCurrency(pricePerPerson, currency)} <span className="text-sm font-normal text-muted-foreground">/ person</span>
      </p>

      <div className="space-y-1.5">
        <Label>Date &amp; time</Label>
        <Select value={availabilityId} onValueChange={setAvailabilityId}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {slots.map((slot) => (
              <SelectItem key={slot.id} value={slot.id}>
                {slotLabel(slot)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1.5">
        <Label>Participants</Label>
        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Decrease participants"
            disabled={participants <= 1}
            onClick={() => setParticipants((p) => Math.max(1, p - 1))}
          >
            <Minus className="h-4 w-4" />
          </Button>
          <span className="w-6 text-center tabular-nums">{participants}</span>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Increase participants"
            disabled={participants >= maxParticipants}
            onClick={() => setParticipants((p) => Math.min(maxParticipants, p + 1))}
          >
            <Plus className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="flex justify-between border-t border-border pt-4 font-semibold">
        <span>Total</span>
        <span>{formatCurrency(total, currency)}</span>
      </div>

      <Button size="lg" className="w-full" onClick={handleBook}>
        Book now
      </Button>
    </div>
  );
}
