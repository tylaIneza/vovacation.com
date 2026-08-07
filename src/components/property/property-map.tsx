import { MapPin, Utensils, Landmark, Plane, ShoppingBag } from "lucide-react";
import { LeafletMapLoader } from "@/components/map/leaflet-map-loader";

interface PropertyMapProps {
  address: string | null;
  cityName: string;
  countryName: string;
  latitude: number | null;
  longitude: number | null;
}

const NEARBY_CATEGORIES = [
  { icon: Utensils, label: "Restaurants" },
  { icon: Landmark, label: "Attractions" },
  { icon: Plane, label: "Airports" },
  { icon: ShoppingBag, label: "Shopping centers" },
];

// Real nearby-places data needs a Places API key that isn't configured yet —
// that section shows its structure honestly rather than inventing fake POIs.
export function PropertyMap({ address, cityName, countryName, latitude, longitude }: PropertyMapProps) {
  const hasCoordinates = latitude != null && longitude != null;

  return (
    <div>
      <h2 className="font-display text-xl font-semibold">Location</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        {address ? `${address}, ` : ""}
        {cityName}, {countryName}
      </p>

      {hasCoordinates ? (
        <div className="relative isolate z-0 mt-4 h-64 overflow-hidden rounded-xl border border-border">
          <LeafletMapLoader
            lat={latitude}
            lng={longitude}
            zoom={15}
            interactive
            className="h-full w-full"
          />
        </div>
      ) : (
        <div className="mt-4 flex h-64 items-center justify-center rounded-xl border border-border bg-gradient-to-br from-primary-50 to-green-50">
          <div className="flex flex-col items-center gap-2 text-muted-foreground">
            <MapPin className="h-8 w-8 text-primary" />
            <p className="text-sm">This property hasn&apos;t set an exact location yet.</p>
          </div>
        </div>
      )}

      <div className="mt-6">
        <h3 className="text-sm font-medium">Nearby</h3>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {NEARBY_CATEGORIES.map((category) => (
            <div
              key={category.label}
              className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-border p-4 text-center text-xs text-muted-foreground transition-colors hover:border-primary-200 hover:bg-primary-50/30"
            >
              <category.icon className="h-5 w-5" />
              {category.label}
              <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium">Coming soon</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
