import type { Metadata } from "next";
import { MapPin } from "lucide-react";
import { getPopularDestinations } from "@/services/destination.service";
import { getRegion, type DestinationRegion } from "@/utils/region";
import { DestinationCard } from "@/components/home/destination-card";
import { EmptyState } from "@/components/ui/empty-state";
import { canonicalAlternates } from "@/lib/seo/metadata";

export const metadata: Metadata = {
  title: "Destinations",
  description: "Browse every destination on VOVACATION, from Rwanda to the rest of the world.",
  alternates: canonicalAlternates("/destinations"),
};
// ISR — public, no session dependency. admin/destination.actions.ts revalidateTags this data on write.
export const revalidate = 3600;

const REGION_ORDER: DestinationRegion[] = ["Rwanda", "African", "International"];

export default async function DestinationsPage() {
  const destinations = await getPopularDestinations(100);

  const groups = REGION_ORDER.map((region) => ({
    region,
    destinations: destinations.filter((d) => getRegion(d.countryCode) === region),
  })).filter((group) => group.destinations.length > 0);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="font-display text-2xl font-bold">Destinations</h1>
      <p className="mt-1 text-sm text-muted-foreground">Explore stays by destination.</p>

      {destinations.length === 0 ? (
        <EmptyState
          icon={MapPin}
          title="No destinations available right now"
          description="Check back soon — new places are added regularly."
          className="mt-10"
        />
      ) : (
        <div className="mt-8 space-y-12">
          {groups.map((group) => (
            <section key={group.region}>
              <h2 className="font-display text-xl font-bold">{group.region}</h2>
              <div className="mt-4 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {group.destinations.map((destination) => (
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
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
