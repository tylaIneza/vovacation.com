import Image from "next/image";
import { BedDouble, Bath, Maximize, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConvertedPrice } from "@/components/layout/converted-price";
import { blurDataURL } from "@/lib/image-placeholder";

export interface RoomOption {
  id: string;
  name: string;
  description: string | null;
  maxGuests: number;
  beds: number;
  bathroomCount: number;
  size: number | null;
  pricePerNight: number;
  currency: string;
  freeCancellation: boolean;
  payAtProperty: boolean;
  images: { url: string; altText: string | null }[];
}

interface RoomCardProps {
  room: RoomOption;
  nights: number;
  selected: boolean;
  available: boolean;
  onSelect: () => void;
}

export function RoomCard({ room, nights, selected, available, onSelect }: RoomCardProps) {
  const total = room.pricePerNight * nights;

  return (
    <div
      className={`flex flex-col gap-4 rounded-xl border p-4 transition-colors sm:flex-row ${
        selected ? "border-primary ring-1 ring-primary" : "border-border hover:border-primary-200"
      }`}
    >
      <div className="relative h-40 w-full shrink-0 overflow-hidden rounded-lg bg-muted sm:w-52">
        {room.images[0] ? (
          <Image
            src={room.images[0].url}
            alt={room.images[0].altText ?? room.name}
            fill
            sizes="208px"
            className="object-cover"
            placeholder="blur"
            blurDataURL={blurDataURL()}
          />
        ) : (
          <div className="h-full w-full bg-gradient-to-br from-gold-100 to-primary-100" />
        )}
      </div>

      <div className="flex flex-1 flex-col">
        <p className="font-display font-semibold">{room.name}</p>
        {room.description ? (
          <p className="mt-1 text-sm text-muted-foreground">{room.description}</p>
        ) : null}

        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
          <span className="flex items-center gap-1">
            <Users className="h-3.5 w-3.5" /> {room.maxGuests} guests
          </span>
          <span className="flex items-center gap-1">
            <BedDouble className="h-3.5 w-3.5" /> {room.beds} bed{room.beds === 1 ? "" : "s"}
          </span>
          <span className="flex items-center gap-1">
            <Bath className="h-3.5 w-3.5" /> {room.bathroomCount} bath
            {room.bathroomCount === 1 ? "" : "s"}
          </span>
          {room.size ? (
            <span className="flex items-center gap-1">
              <Maximize className="h-3.5 w-3.5" /> {room.size} m²
            </span>
          ) : null}
        </div>

        {room.freeCancellation ? (
          <p className="mt-2 text-sm font-medium text-green-600">Free cancellation</p>
        ) : null}
        {room.payAtProperty ? (
          <p className="text-sm text-muted-foreground">Pay at the property</p>
        ) : null}

        <div className="mt-auto flex items-end justify-between gap-4 pt-3">
          <div>
            <p className="text-lg font-semibold">
              <ConvertedPrice amount={room.pricePerNight} currency={room.currency} />
              <span className="text-sm font-normal text-muted-foreground"> / night</span>
            </p>
            {nights > 0 ? (
              <p className="text-sm text-muted-foreground">
                <ConvertedPrice amount={total} currency={room.currency} /> total for {nights} night
                {nights === 1 ? "" : "s"}
              </p>
            ) : null}
            {!available ? (
              <p className="text-sm font-medium text-destructive">Not available for these dates</p>
            ) : null}
          </div>
          <Button variant={selected ? "default" : "outline"} disabled={!available} onClick={onSelect}>
            {selected ? "Selected" : "Select"}
          </Button>
        </div>
      </div>
    </div>
  );
}
