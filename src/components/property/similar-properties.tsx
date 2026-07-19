import { PropertyCard } from "@/components/home/property-card";
import type { FeaturedProperty } from "@/services/property.service";

export function SimilarProperties({ properties }: { properties: FeaturedProperty[] }) {
  if (properties.length === 0) return null;

  return (
    <div>
      <h2 className="font-display text-xl font-semibold">Similar properties</h2>
      <div className="mt-4 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {properties.map((property) => (
          <PropertyCard key={property.id} {...property} />
        ))}
      </div>
    </div>
  );
}
