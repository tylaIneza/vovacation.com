"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DestinationCombobox } from "./destination-combobox";
import { posthog } from "@/lib/analytics/posthog-client";

/**
 * The homepage's hero search bar (hero-search-bar.tsx) is the only place
 * a guest could change destination before this — once on /search, there
 * was no way to search a different destination without navigating back to
 * "/". Reuses the same DestinationCombobox (and so the same cached
 * autocomplete data, see getSearchableDestinations in
 * destination.service.ts) rather than a second implementation.
 */
export function SearchDestinationBar({ destinations }: { destinations?: string[] }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [destination, setDestination] = useState(searchParams.get("destination") ?? "");

  function handleSearch() {
    const params = new URLSearchParams(searchParams.toString());
    if (destination) params.set("destination", destination);
    else params.delete("destination");
    params.set("page", "1");
    posthog.capture("search_performed", { destination, source: "results_page" });
    router.push(`/search?${params.toString()}`);
  }

  return (
    <div className="flex flex-col gap-2 rounded-xl border border-border bg-card p-2 sm:flex-row sm:items-center">
      <DestinationCombobox value={destination} onChange={setDestination} destinations={destinations} className="flex-1" />
      <Button onClick={handleSearch} className="gap-2 sm:w-auto">
        <Search className="h-4 w-4" />
        Search
      </Button>
    </div>
  );
}
