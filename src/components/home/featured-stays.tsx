import { getFeaturedProperties } from "@/services/property.service";
import { PropertyCard } from "./property-card";
import { AnimatedSection } from "./animated-section";
import { T } from "@/components/i18n/t";

export async function FeaturedStays() {
  const properties = await getFeaturedProperties(8);

  if (properties.length === 0) {
    return null;
  }

  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <AnimatedSection>
        <h2 className="font-display text-2xl font-bold sm:text-3xl">
          <T path="home.featuredStays.title" />
        </h2>
        <p className="mt-1 text-muted-foreground">
          <T path="home.featuredStays.subtitle" />
        </p>
      </AnimatedSection>
      <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {properties.map((property, index) => (
          <AnimatedSection key={property.id} delay={index * 0.05}>
            <PropertyCard {...property} />
          </AnimatedSection>
        ))}
      </div>
    </section>
  );
}
