"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Loader2, LocateFixed } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LeafletMapLoader } from "@/components/map/leaflet-map-loader";

// No country/city picked yet and no coordinates set — center on the world
// rather than defaulting to a specific country's fallback (e.g. "null
// island" at 0,0) that would bias new partners toward the wrong region.
const WORLD_CENTER = { lat: 20, lng: 0 };
const WORLD_ZOOM = 2;
const LOCATED_ZOOM = 14;

interface LocationPickerProps {
  latitude?: number;
  longitude?: number;
  onChange: (latitude: number | undefined, longitude: number | undefined) => void;
  /**
   * Fired only when coordinates come from "Use my current location" — not
   * from map clicks/drags/typed values — so the parent can auto-fill
   * Country/City off a deliberate "this is where I am" signal without that
   * also firing on every small manual pin nudge.
   */
  onLocate?: (latitude: number, longitude: number) => void;
  /** Selected city's coordinates, used to center the map before an exact location is set. */
  fallbackCenter?: { lat: number; lng: number } | null;
  latitudeError?: string;
  longitudeError?: string;
}

export function LocationPicker({
  latitude,
  longitude,
  onChange,
  onLocate,
  fallbackCenter,
  latitudeError,
  longitudeError,
}: LocationPickerProps) {
  const [locating, setLocating] = useState(false);

  const hasCoords = latitude !== undefined && longitude !== undefined;
  const center = hasCoords ? { lat: latitude, lng: longitude } : (fallbackCenter ?? WORLD_CENTER);
  const zoom = hasCoords ? LOCATED_ZOOM : fallbackCenter ? 11 : WORLD_ZOOM;

  function useCurrentLocation() {
    if (!navigator.geolocation) {
      toast.error("Your browser doesn't support geolocation.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        onChange(position.coords.latitude, position.coords.longitude);
        onLocate?.(position.coords.latitude, position.coords.longitude);
        setLocating(false);
      },
      (error) => {
        setLocating(false);
        toast.error(
          error.code === error.PERMISSION_DENIED
            ? "Location permission was denied — set it manually on the map instead."
            : "Couldn't get your current location — set it manually on the map instead.",
        );
      },
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <Label>Property location</Label>
        <Button type="button" variant="outline" size="sm" onClick={useCurrentLocation} disabled={locating}>
          {locating ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <LocateFixed className="h-3.5 w-3.5" />
          )}
          Use my current location
        </Button>
      </div>

      <div className="relative isolate z-0 h-64 w-full overflow-hidden rounded-xl border border-border">
        <LeafletMapLoader
          lat={center.lat}
          lng={center.lng}
          zoom={zoom}
          interactive
          onLocationSelect={(lat, lng) => onChange(lat, lng)}
          className="h-full w-full"
        />
      </div>
      <p className="text-xs text-muted-foreground">
        Click anywhere on the map or drag the pin to set the exact location.
      </p>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="latitude">Latitude</Label>
          <Input
            id="latitude"
            type="number"
            step="any"
            min={-90}
            max={90}
            value={latitude ?? ""}
            onChange={(e) => onChange(e.target.value === "" ? undefined : Number(e.target.value), longitude)}
          />
          {latitudeError ? <p className="text-sm text-destructive">{latitudeError}</p> : null}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="longitude">Longitude</Label>
          <Input
            id="longitude"
            type="number"
            step="any"
            min={-180}
            max={180}
            value={longitude ?? ""}
            onChange={(e) => onChange(latitude, e.target.value === "" ? undefined : Number(e.target.value))}
          />
          {longitudeError ? <p className="text-sm text-destructive">{longitudeError}</p> : null}
        </div>
      </div>
    </div>
  );
}
