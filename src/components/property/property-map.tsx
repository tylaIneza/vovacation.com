import { MapPin, Utensils, Landmark, Plane, ShoppingBag } from "lucide-react";

interface PropertyMapProps {
  address: string | null;
  cityName: string;
  countryName: string;
}

const NEARBY_CATEGORIES = [
  { icon: Utensils, label: "Restaurants" },
  { icon: Landmark, label: "Attractions" },
  { icon: Plane, label: "Airports" },
  { icon: ShoppingBag, label: "Shopping centers" },
];

// Real geocoding/places data needs a maps API key that isn't configured yet —
// this shows the section structure honestly rather than inventing fake POIs.
export function PropertyMap({ address, cityName, countryName }: PropertyMapProps) {
  return (
    <div>
      <h2 className="font-display text-xl font-semibold">Location</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        {address ? `${address}, ` : ""}
        {cityName}, {countryName}
      </p>

      <div className="mt-4 flex h-64 items-center justify-center rounded-xl border border-border bg-gradient-to-br from-primary-50 to-green-50">
        <div className="flex flex-col items-center gap-2 text-muted-foreground">
          <MapPin className="h-8 w-8 text-primary" />
          <p className="text-sm">Connect Mapbox or Google Maps for an interactive map.</p>
        </div>
      </div>

      <div className="mt-6">
        <h3 className="text-sm font-medium">Nearby</h3>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {NEARBY_CATEGORIES.map((category) => (
            <div
              key={category.label}
              className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-border p-4 text-center text-xs text-muted-foreground"
            >
              <category.icon className="h-5 w-5" />
              {category.label}
              <span className="text-[11px]">Coming soon</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
