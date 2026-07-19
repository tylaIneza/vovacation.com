import Image from "next/image";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/utils/currency";
import { format } from "date-fns";

interface RoomForReview {
  id: string;
  name: string;
  description: string | null;
  maxGuests: number;
  beds: number;
  bathroomCount: number;
  size: number | null;
  pricePerNight: number;
  currency: string;
  quantity: number;
  status: string;
  freeCancellation: boolean;
  payAtProperty: boolean;
  images: { id: string; url: string; altText: string | null }[];
  availability: { id: string; date: Date; totalUnits: number; bookedUnits: number; isBlocked: boolean }[];
}

export function ReviewRoomCard({ room }: { room: RoomForReview }) {
  const upcoming = room.availability
    .filter((a) => new Date(a.date) >= new Date(new Date().setHours(0, 0, 0, 0)))
    .slice(0, 14);

  return (
    <details className="group rounded-xl border border-border bg-card open:shadow-sm" open>
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4">
        <div>
          <p className="font-display text-sm font-bold">{room.name}</p>
          <p className="text-xs text-muted-foreground">
            {formatCurrency(room.pricePerNight, room.currency)}/night · {room.maxGuests} guests ·{" "}
            {room.quantity} unit{room.quantity === 1 ? "" : "s"}
          </p>
        </div>
        <Badge variant={room.status === "AVAILABLE" ? "default" : "outline"}>{room.status}</Badge>
      </summary>

      <div className="space-y-4 border-t border-border p-4">
        {room.description ? <p className="text-sm text-muted-foreground">{room.description}</p> : null}

        <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
          <div>
            <dt className="text-xs text-muted-foreground">Max guests</dt>
            <dd className="font-medium">{room.maxGuests}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Beds</dt>
            <dd className="font-medium">{room.beds}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Bathrooms</dt>
            <dd className="font-medium">{room.bathroomCount}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Size</dt>
            <dd className="font-medium">{room.size ? `${room.size} m²` : "—"}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Base price</dt>
            <dd className="font-medium">{formatCurrency(room.pricePerNight, room.currency)}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Currency</dt>
            <dd className="font-medium">{room.currency}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Units available</dt>
            <dd className="font-medium">{room.quantity}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Cancellation</dt>
            <dd className="font-medium">{room.freeCancellation ? "Free cancellation" : "Non-refundable"}</dd>
          </div>
        </dl>
        <p className="text-xs text-muted-foreground">
          {room.payAtProperty ? "Pay at property allowed" : "Pay online only"}
        </p>

        <div>
          <p className="mb-2 text-xs font-medium text-muted-foreground">Room images</p>
          {room.images.length === 0 ? (
            <p className="text-sm text-muted-foreground">No room images submitted</p>
          ) : (
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
              {room.images.map((image) => (
                <div key={image.id} className="relative aspect-square overflow-hidden rounded-md bg-muted">
                  <Image src={image.url} alt={image.altText ?? ""} fill sizes="120px" className="object-cover" />
                </div>
              ))}
            </div>
          )}
        </div>

        <div>
          <p className="mb-2 text-xs font-medium text-muted-foreground">
            Upcoming availability {upcoming.length > 0 ? `(next ${upcoming.length})` : ""}
          </p>
          {upcoming.length === 0 ? (
            <p className="text-sm text-muted-foreground">No upcoming availability configured</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {upcoming.map((a) => (
                <span
                  key={a.id}
                  className={`rounded border px-1.5 py-0.5 text-[11px] ${
                    a.isBlocked
                      ? "border-destructive/30 bg-destructive/10 text-destructive"
                      : "border-border bg-muted text-muted-foreground"
                  }`}
                  title={a.isBlocked ? "Blocked" : `${a.totalUnits - a.bookedUnits} of ${a.totalUnits} open`}
                >
                  {format(new Date(a.date), "MMM d")}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </details>
  );
}
