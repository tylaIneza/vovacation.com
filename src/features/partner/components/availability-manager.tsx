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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { setMyRoomAvailability } from "@/actions/partner/property.actions";
import { AvailabilityCalendar } from "@/features/partner/components/availability-calendar";

interface Room {
  id: string;
  name: string;
  quantity: number;
  availability: { date: Date; totalUnits: number; isBlocked: boolean }[];
  bookings: { checkInDate: Date; checkOutDate: Date }[];
}

interface AvailabilityFormValues {
  roomId: string;
  startDate: string;
  endDate: string;
  totalUnits: number;
  isBlocked: boolean;
}

export function AvailabilityManager({ propertyId, rooms }: { propertyId: string; rooms: Room[] }) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const { register, handleSubmit, control, watch } = useForm<AvailabilityFormValues>({
    defaultValues: { roomId: rooms[0]?.id, totalUnits: rooms[0]?.quantity ?? 1, isBlocked: false },
  });

  if (rooms.length === 0) {
    return <p className="text-sm text-muted-foreground">Add a room first to set its availability.</p>;
  }

  const selectedRoomId = watch("roomId");
  const selectedRoom = rooms.find((r) => r.id === selectedRoomId);
  const futureDates = (selectedRoom?.availability ?? [])
    .filter((a) => new Date(a.date) >= new Date(new Date().setHours(0, 0, 0, 0)))
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  async function onSubmit(values: AvailabilityFormValues) {
    setSubmitting(true);
    const result = await setMyRoomAvailability(values.roomId, propertyId, {
      startDate: values.startDate,
      endDate: values.endDate,
      totalUnits: Number(values.totalUnits),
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
      <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 gap-4 sm:grid-cols-5 sm:items-end">
        <div className="space-y-1.5 sm:col-span-2">
          <Label>Room</Label>
          <Controller
            control={control}
            name="roomId"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {rooms.map((room) => (
                    <SelectItem key={room.id} value={room.id}>
                      {room.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="startDate">From</Label>
          <Input id="startDate" type="date" {...register("startDate", { required: true })} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="endDate">To</Label>
          <Input id="endDate" type="date" {...register("endDate", { required: true })} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="totalUnits">Units</Label>
          <Input id="totalUnits" type="number" min={0} {...register("totalUnits", { valueAsNumber: true })} />
        </div>
        <div className="flex items-center justify-between gap-2 sm:col-span-2">
          <Label htmlFor="isBlocked">Block these dates</Label>
          <Controller
            control={control}
            name="isBlocked"
            render={({ field }) => <Switch id="isBlocked" checked={field.value} onCheckedChange={field.onChange} />}
          />
        </div>
        <Button type="submit" disabled={submitting} className="gap-2 sm:col-span-1">
          {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {submitting ? "Saving…" : "Save"}
        </Button>
      </form>

      {selectedRoom ? (
        <>
          <div className="text-xs text-muted-foreground">
            {futureDates.length === 0
              ? "No custom availability set for this room — showing default units unless booked."
              : `${futureDates.length} custom date${futureDates.length === 1 ? "" : "s"} configured, next: ${new Date(futureDates[0].date).toLocaleDateString()}`}
          </div>
          <AvailabilityCalendar
            availability={selectedRoom.availability}
            bookedRanges={selectedRoom.bookings}
            defaultUnits={selectedRoom.quantity}
          />
        </>
      ) : null}
    </div>
  );
}
