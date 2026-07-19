"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { DateRange } from "react-day-picker";
import { format, addDays } from "date-fns";
import { DateRangeField } from "@/components/search/date-range-field";
import { GuestsPicker, type GuestCounts } from "@/components/search/guests-picker";
import { RoomCard, type RoomOption } from "./room-card";
import { checkRoomsAvailability } from "@/actions/booking.actions";
import { nightsBetween } from "@/utils/date";
import { Button } from "@/components/ui/button";

interface RoomSelectorProps {
  rooms: RoomOption[];
}

export function RoomSelector({ rooms }: RoomSelectorProps) {
  const router = useRouter();
  const [dateRange, setDateRange] = useState<DateRange | undefined>({
    from: addDays(new Date(), 3),
    to: addDays(new Date(), 5),
  });
  const [guests, setGuests] = useState<GuestCounts>({ adults: 2, children: 0, rooms: 1 });
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
  const [availability, setAvailability] = useState<Record<string, boolean>>({});
  const [isPending, startTransition] = useTransition();

  const nights = dateRange?.from && dateRange?.to ? nightsBetween(dateRange.from, dateRange.to) : 0;

  useEffect(() => {
    if (!dateRange?.from || !dateRange?.to) return;
    const checkIn = format(dateRange.from, "yyyy-MM-dd");
    const checkOut = format(dateRange.to, "yyyy-MM-dd");
    startTransition(async () => {
      const result = await checkRoomsAvailability(
        rooms.map((r) => r.id),
        checkIn,
        checkOut,
      );
      setAvailability(result);
    });
  }, [dateRange?.from, dateRange?.to, rooms]);

  function handleContinue() {
    if (!selectedRoomId || !dateRange?.from || !dateRange?.to) return;
    const params = new URLSearchParams({
      roomId: selectedRoomId,
      checkIn: format(dateRange.from, "yyyy-MM-dd"),
      checkOut: format(dateRange.to, "yyyy-MM-dd"),
      adults: String(guests.adults),
      children: String(guests.children),
    });
    router.push(`/checkout?${params.toString()}`);
  }

  const selectedRoom = rooms.find((r) => r.id === selectedRoomId);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 rounded-xl border border-border p-2 sm:flex-row sm:items-center">
        <DateRangeField value={dateRange} onChange={setDateRange} className="sm:flex-1" />
        <GuestsPicker value={guests} onChange={setGuests} className="sm:flex-1" />
      </div>

      <div className="space-y-4">
        {rooms.map((room) => (
          <RoomCard
            key={room.id}
            room={room}
            nights={nights}
            selected={selectedRoomId === room.id}
            available={availability[room.id] !== false}
            onSelect={() => setSelectedRoomId(room.id)}
          />
        ))}
      </div>

      {selectedRoom ? (
        <div className="sticky bottom-4 z-10 flex items-center justify-between rounded-xl border border-border bg-card p-4 shadow-lg">
          <div className="text-sm">
            <p className="font-medium">{selectedRoom.name}</p>
            <p className="text-muted-foreground">
              {nights} night{nights === 1 ? "" : "s"} · {guests.adults + guests.children} guests
            </p>
          </div>
          <Button onClick={handleContinue} disabled={isPending || nights === 0}>
            Continue to booking
          </Button>
        </div>
      ) : null}
    </div>
  );
}
