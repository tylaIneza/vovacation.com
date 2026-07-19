import { getPopularDestinations, type PopularDestination } from "@/services/destination.service";
import { getRegion, type DestinationRegion } from "@/utils/region";
import { DestinationTabs } from "./destination-tabs";
import { AnimatedSection } from "./animated-section";

export async function PopularDestinations() {
  const destinations = await getPopularDestinations(12);

  if (destinations.length === 0) {
    return null;
  }

  const groups: Record<DestinationRegion, PopularDestination[]> = {
    Rwanda: [],
    African: [],
    International: [],
  };
  for (const destination of destinations) {
    groups[getRegion(destination.countryCode)].push(destination);
  }

  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <AnimatedSection>
        <h2 className="font-display text-2xl font-bold sm:text-3xl">Popular destinations</h2>
        <p className="mt-1 text-muted-foreground">Trending places to stay around the world.</p>
      </AnimatedSection>
      <AnimatedSection delay={0.1} className="mt-8">
        <DestinationTabs groups={groups} />
      </AnimatedSection>
    </section>
  );
}
