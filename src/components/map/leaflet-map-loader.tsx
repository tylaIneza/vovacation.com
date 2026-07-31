"use client";

import dynamic from "next/dynamic";
import { MapPin } from "lucide-react";
import type { LeafletMapProps } from "./leaflet-map";

// Leaflet touches `window` at module scope, so it can never run during SSR —
// this must be a client-only dynamic import, not just a "use client" file.
export const LeafletMapLoader = dynamic<LeafletMapProps>(
  () => import("./leaflet-map").then((mod) => mod.LeafletMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center bg-muted">
        <MapPin className="h-6 w-6 animate-pulse text-muted-foreground" />
      </div>
    ),
  },
);
