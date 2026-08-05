"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DestinationCard } from "./destination-card";
import type { PopularDestination } from "@/services/destination.service";
import type { DestinationRegion } from "@/utils/region";

interface DestinationTabsProps {
  groups: Record<DestinationRegion, PopularDestination[]>;
}

const REGION_ORDER: DestinationRegion[] = ["Rwanda", "African", "International"];

export function DestinationTabs({ groups }: DestinationTabsProps) {
  const availableRegions = REGION_ORDER.filter((region) => groups[region].length > 0);
  const defaultRegion = availableRegions[0];

  if (!defaultRegion) return null;

  return (
    <Tabs defaultValue={defaultRegion}>
      <TabsList>
        {availableRegions.map((region) => (
          <TabsTrigger key={region} value={region}>
            {region}
          </TabsTrigger>
        ))}
      </TabsList>
      {availableRegions.map((region) => (
        <TabsContent key={region} value={region}>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {groups[region].map((destination, index) => (
              <DestinationCard
                key={destination.id}
                title={destination.title}
                countryName={destination.countryName}
                image={destination.image}
                propertyCount={destination.propertyCount}
                slug={destination.slug}
                // Radix keeps every tab's content mounted (just hidden via
                // CSS), so this must be scoped to the default/visible
                // region's first card specifically — prioritizing an image
                // in a hidden tab would just compete for bandwidth with the
                // one that's actually the LCP element.
                priority={region === defaultRegion && index === 0}
              />
            ))}
          </div>
        </TabsContent>
      ))}
    </Tabs>
  );
}
