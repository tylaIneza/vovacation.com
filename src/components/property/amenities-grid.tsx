import {
  Wifi,
  Waves,
  Sparkles,
  Coffee,
  Car,
  Dumbbell,
  ParkingSquare,
  PawPrint,
  Utensils,
  Snowflake,
  type LucideIcon,
} from "lucide-react";

const AMENITY_ICONS: Record<string, LucideIcon> = {
  "Free Wi-Fi": Wifi,
  "Swimming pool": Waves,
  Spa: Sparkles,
  "Breakfast included": Coffee,
  "Airport shuttle": Car,
  "Fitness center": Dumbbell,
  "Free parking": ParkingSquare,
  "Pet friendly": PawPrint,
  Restaurant: Utensils,
  "Air conditioning": Snowflake,
};

export function AmenitiesGrid({ amenities }: { amenities: { id: string; name: string }[] }) {
  if (amenities.length === 0) return null;

  return (
    <div className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3">
      {amenities.map((amenity) => {
        const Icon = AMENITY_ICONS[amenity.name] ?? Sparkles;
        return (
          <div key={amenity.id} className="flex items-center gap-2.5 text-sm">
            <Icon className="h-4 w-4 shrink-0 text-primary" />
            {amenity.name}
          </div>
        );
      })}
    </div>
  );
}
