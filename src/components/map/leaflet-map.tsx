"use client";

import { useEffect, useRef } from "react";
import { MapContainer, TileLayer, Marker, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";

// Leaflet's default marker images resolve relative to the page URL, not the
// bundled asset path, so they 404 under Next.js/Webpack. A DivIcon built
// from an inline SVG (matching lucide's MapPin) sidesteps that entirely.
const pinIcon = L.divIcon({
  className: "",
  html: `<svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#00A1DE" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="filter: drop-shadow(0 2px 3px rgb(0 0 0 / 0.35))">
    <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" fill="#00A1DE" fill-opacity="0.15" />
    <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
    <circle cx="12" cy="10" r="3" fill="#00A1DE" />
  </svg>`,
  iconSize: [36, 36],
  iconAnchor: [18, 34],
});

interface RecenterProps {
  lat: number;
  lng: number;
}

// A same-viewport click or marker drag should only pan (preserve the user's
// zoom); a distant jump — geolocation, or typing coordinates on the other
// side of the map — should also zoom in, or the pin lands off-screen.
const DISTANT_JUMP_DEGREES = 1;
const JUMP_ZOOM = 14;

function Recenter({ lat, lng }: RecenterProps) {
  const map = useMap();
  // MapContainer's own `center` prop already places it correctly on mount —
  // this only needs to react to *later* coordinate changes.
  const previous = useRef<{ lat: number; lng: number } | null>({ lat, lng });

  useEffect(() => {
    if (previous.current && previous.current.lat === lat && previous.current.lng === lng) {
      return;
    }

    const isDistantJump =
      !previous.current ||
      Math.abs(previous.current.lat - lat) > DISTANT_JUMP_DEGREES ||
      Math.abs(previous.current.lng - lng) > DISTANT_JUMP_DEGREES;

    map.setView([lat, lng], isDistantJump ? JUMP_ZOOM : map.getZoom(), { animate: true });
    previous.current = { lat, lng };
    // Only re-run when the coordinates themselves change — not on every
    // render, which would fight the user's own pan/zoom interactions.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lat, lng]);
  return null;
}

function ClickHandler({ onSelect }: { onSelect: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(e) {
      onSelect(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

export interface LeafletMapProps {
  lat: number;
  lng: number;
  zoom?: number;
  interactive?: boolean;
  onLocationSelect?: (lat: number, lng: number) => void;
  className?: string;
}

export function LeafletMap({ lat, lng, zoom = 13, interactive = false, onLocationSelect, className }: LeafletMapProps) {
  return (
    <MapContainer
      center={[lat, lng]}
      zoom={zoom}
      scrollWheelZoom={interactive}
      dragging={interactive}
      doubleClickZoom={interactive}
      touchZoom={interactive}
      zoomControl={interactive}
      attributionControl={interactive}
      className={className}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <Marker
        position={[lat, lng]}
        icon={pinIcon}
        draggable={interactive && !!onLocationSelect}
        eventHandlers={{
          // Leaflet marks its marker div role="button" tabindex="0" for
          // keyboard users but never gives it an accessible name — the `alt`
          // option is a no-op here since it only applies to <img> icons, and
          // this is a DivIcon. `add` fires once Leaflet has actually created
          // the icon element (a ref callback fires too early, before it
          // exists), so set aria-label on it there.
          add: (e) => {
            (e.target as L.Marker).getElement()?.setAttribute("aria-label", "Property location on map");
          },
          ...(onLocationSelect
            ? {
                dragend: (e) => {
                  const marker = e.target as L.Marker;
                  const position = marker.getLatLng();
                  onLocationSelect(position.lat, position.lng);
                },
              }
            : {}),
        }}
      />
      {interactive && onLocationSelect ? <ClickHandler onSelect={onLocationSelect} /> : null}
      <Recenter lat={lat} lng={lng} />
    </MapContainer>
  );
}
