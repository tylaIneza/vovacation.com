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
            {groups[region].map((destination) => (
              <DestinationCard
                key={destination.id}
                title={destination.title}
                countryName={destination.countryName}
                image={destination.image}
                propertyCount={destination.propertyCount}
                slug={destination.slug}
              />
            ))}
          </div>
        </TabsContent>
      ))}
    </Tabs>
  );
}
