import { MapPin } from "lucide-react";

interface SearchMapPlaceholderProps {
  points: { id: string; name: string; latitude: number | null; longitude: number | null }[];
}

// Lightweight, dependency-free stand-in for an interactive map (Mapbox/Google
// Maps needs an API key that isn't part of this build yet). Plots results by
// normalized lat/lng within the panel so the layout is ready to swap in a
// real map provider later.
export function SearchMapPlaceholder({ points }: SearchMapPlaceholderProps) {
  const located = points.filter(
    (p): p is typeof p & { latitude: number; longitude: number } =>
      p.latitude != null && p.longitude != null,
  );

  const lats = located.map((p) => p.latitude);
  const lngs = located.map((p) => p.longitude);
  const bounds = {
    minLat: Math.min(...lats, -1),
    maxLat: Math.max(...lats, 1),
    minLng: Math.min(...lngs, -1),
    maxLng: Math.max(...lngs, 1),
  };
  const latSpan = bounds.maxLat - bounds.minLat || 1;
  const lngSpan = bounds.maxLng - bounds.minLng || 1;

  return (
    <div className="sticky top-20 h-[calc(100vh-6rem)] overflow-hidden rounded-xl border border-border bg-gradient-to-br from-primary-50 to-green-50">
      <div className="relative h-full w-full">
        {located.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-muted-foreground">
            <MapPin className="h-8 w-8" aria-hidden="true" />
            <p className="max-w-[16rem] text-sm">No locations to plot for these results yet.</p>
          </div>
        ) : null}
        {located.map((point) => {
          const left = ((point.longitude - bounds.minLng) / lngSpan) * 80 + 10;
          const top = (1 - (point.latitude - bounds.minLat) / latSpan) * 80 + 10;
          return (
            <div
              key={point.id}
              title={point.name}
              className="absolute flex -translate-x-1/2 -translate-y-full flex-col items-center"
              style={{ left: `${left}%`, top: `${top}%` }}
            >
              <MapPin className="h-6 w-6 fill-primary text-primary-800 drop-shadow" />
            </div>
          );
        })}

        <div className="absolute inset-x-0 bottom-0 bg-background/90 p-3 text-center text-xs text-muted-foreground backdrop-blur">
          Map view — connect Mapbox or Google Maps for an interactive map.
        </div>
      </div>
    </div>
  );
}
