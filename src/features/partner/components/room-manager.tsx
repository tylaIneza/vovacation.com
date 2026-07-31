"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/utils/currency";
import { RoomFormDialog } from "./room-form-dialog";
import { RoomImageManager } from "./room-image-manager";
import { deleteMyRoom } from "@/actions/partner/property.actions";
import type { getMyPropertyById } from "@/services/partner/property.service";

type PartnerPropertyDetail = NonNullable<Awaited<ReturnType<typeof getMyPropertyById>>>;

// Prisma's Decimal isn't a plain object, so it can't cross the
// Server -> Client Component boundary — the caller converts it to a number.
export type SerializableRoom = Omit<PartnerPropertyDetail["rooms"][number], "pricePerNight"> & {
  pricePerNight: number;
};

export function RoomManager({
  propertyId,
  rooms,
}: {
  propertyId: string;
  rooms: SerializableRoom[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handleDelete(roomId: string) {
    startTransition(async () => {
      const result = await deleteMyRoom(roomId, propertyId);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success("Room removed");
      router.refresh();
    });
  }

  return (
    <div className="space-y-3">
      {rooms.length === 0 ? (
        <p className="text-sm text-muted-foreground">No rooms yet.</p>
      ) : (
        rooms.map((room) => (
          <div key={room.id} className="rounded-lg border border-border p-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">{room.name}</p>
                <p className="text-xs text-muted-foreground">
                  {formatCurrency(room.pricePerNight, room.currency)}/night · {room.maxGuests}{" "}
                  guests · {room.quantity} unit{room.quantity === 1 ? "" : "s"} · {room.status}
                </p>
              </div>
              <div className="flex gap-2">
                <RoomFormDialog
                  propertyId={propertyId}
                  roomId={room.id}
                  defaultValues={{
                    name: room.name,
                    description: room.description ?? "",
                    maxGuests: room.maxGuests,
                    beds: room.beds,
                    bathroomCount: room.bathroomCount,
                    size: room.size ?? undefined,
                    pricePerNight: room.pricePerNight,
                    currency: room.currency,
                    quantity: room.quantity,
                    freeCancellation: room.freeCancellation,
                    payAtProperty: room.payAtProperty,
                  }}
                  trigger={
                    <Button variant="outline" size="sm">
                      Edit
                    </Button>
                  }
                />
                <Button
                  variant="outline"
                  size="sm"
                  disabled={isPending}
                  onClick={() => handleDelete(room.id)}
                >
                  Remove
                </Button>
              </div>
            </div>
            <RoomImageManager propertyId={propertyId} roomId={room.id} images={room.images} />
          </div>
        ))
      )}

      <RoomFormDialog
        propertyId={propertyId}
        trigger={
          <Button variant="outline" size="sm">
            Add room
          </Button>
        }
      />
    </div>
  );
}
