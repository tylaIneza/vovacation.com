import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { getDestinationBySlug } from "@/services/destination.service";
import { searchProperties } from "@/services/search.service";
import { parseSearchFilters } from "@/types/search";
import { Button } from "@/components/ui/button";
import { PropertyResultCard } from "@/components/search/property-result-card";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";
import { siteConfig } from "@/config/site";
import { JsonLd } from "@/lib/seo/json-ld-script";
import { canonicalAlternates } from "@/lib/seo/metadata";

interface DestinationPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: DestinationPageProps): Promise<Metadata> {
  const { slug } = await params;
  const destination = await getDestinationBySlug(slug);
  if (!destination) return { title: "Destination" };

  const description =
    destination.description ??
    `Find stays in ${destination.title}, ${destination.countryName} — ${destination.propertyCount} propert${destination.propertyCount === 1 ? "y" : "ies"} available.`;

  return {
    title: destination.title,
    description,
    alternates: canonicalAlternates(`/destinations/${destination.slug}`),
    // og:image / twitter:image come from opengraph-image.tsx in this same
    // segment — no images field here to avoid a duplicate tag.
    openGraph: { title: destination.title, description },
    twitter: { card: "summary_large_image", title: destination.title, description },
  };
}

// ISR — public, no session dependency. admin/destination.actions.ts revalidatePaths this on write.
export const revalidate = 3600;

export default async function DestinationDetailPage({ params }: DestinationPageProps) {
  const { slug } = await params;
  const destination = await getDestinationBySlug(slug);
  if (!destination) notFound();

  // Reuses the same search service/filters the /search page uses — just a
  // small teaser grid, not a full paginated listing.
  const { results: properties } = await searchProperties(parseSearchFilters({ destination: destination.cityName }));

  const destinationJsonLd = {
    "@context": "https://schema.org",
    "@type": "TouristDestination",
    name: destination.title,
    description: destination.description ?? undefined,
    url: `${siteConfig.url}/destinations/${destination.slug}`,
    image: destination.image ?? undefined,
    containedInPlace: { "@type": "Country", name: destination.countryName },
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <JsonLd data={destinationJsonLd} />
      <Breadcrumbs items={[{ name: destination.title, path: `/destinations/${destination.slug}` }]} />

      {destination.image ? (
        <div className="relative mt-4 h-64 w-full overflow-hidden rounded-xl">
          <Image src={destination.image} alt={destination.title} fill sizes="768px" className="object-cover" priority />
        </div>
      ) : null}

      <h1 className="mt-6 font-display text-2xl font-bold sm:text-3xl">{destination.title}</h1>
      <p className="mt-2 text-muted-foreground">
        {destination.countryName} · {destination.propertyCount} propert
        {destination.propertyCount === 1 ? "y" : "ies"} available
      </p>

      {destination.description ? <p className="mt-6 text-muted-foreground">{destination.description}</p> : null}

      <Button asChild size="lg" className="mt-8">
        <Link href={`/search?destination=${encodeURIComponent(destination.cityName)}`}>
          See stays in {destination.title}
        </Link>
      </Button>

      {properties.length > 0 ? (
        <div className="mt-12 max-w-none">
          <h2 className="font-display text-xl font-semibold">Popular stays in {destination.title}</h2>
          <div className="mt-4 grid grid-cols-1 gap-6 sm:grid-cols-2">
            {properties.slice(0, 4).map((property, index) => (
              <PropertyResultCard key={property.id} {...property} priority={index === 0} />
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
