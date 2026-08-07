"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import type { DateRange } from "react-day-picker";
import { format } from "date-fns";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DestinationCombobox } from "./destination-combobox";
import { DateRangeField } from "./date-range-field";
import { GuestsPicker, type GuestCounts } from "./guests-picker";
import { useTranslations } from "@/hooks/use-translations";
import { posthog } from "@/lib/analytics/posthog-client";

interface HeroSearchBarProps {
  destinations?: string[];
}

export function HeroSearchBar({ destinations }: HeroSearchBarProps) {
  const router = useRouter();
  const t = useTranslations();
  const [destination, setDestination] = useState("");
  const [dateRange, setDateRange] = useState<DateRange | undefined>();
  const [guests, setGuests] = useState<GuestCounts>({ adults: 2, children: 0, rooms: 1 });

  function handleSearch() {
    if (!destination) {
      toast.error(t.hero.destinationRequiredToast);
      return;
    }

    const params = new URLSearchParams();
    params.set("destination", destination);
    if (dateRange?.from) params.set("checkIn", format(dateRange.from, "yyyy-MM-dd"));
    if (dateRange?.to) params.set("checkOut", format(dateRange.to, "yyyy-MM-dd"));
    params.set("adults", String(guests.adults));
    params.set("children", String(guests.children));
    params.set("rooms", String(guests.rooms));

    posthog.capture("search_performed", { destination, hasDates: Boolean(dateRange?.from), source: "hero" });
    router.push(`/search?${params.toString()}`);
  }

  return (
    <div className="w-full max-w-4xl rounded-2xl border border-border bg-card p-2 shadow-xl shadow-primary-900/10 sm:p-3">
      <div className="flex flex-col divide-y divide-border sm:flex-row sm:items-center sm:divide-x sm:divide-y-0">
        <DestinationCombobox
          value={destination}
          onChange={setDestination}
          destinations={destinations}
          className="sm:flex-[1.3]"
        />
        <DateRangeField value={dateRange} onChange={setDateRange} className="sm:flex-1" />
        <GuestsPicker value={guests} onChange={setGuests} className="sm:flex-1" />
        <div className="p-1 sm:pl-2">
          <Button onClick={handleSearch} size="lg" className="w-full gap-2 sm:w-auto">
            <Search className="h-4 w-4" />
            {t.hero.searchButton}
          </Button>
        </div>
      </div>
    </div>
  );
}
