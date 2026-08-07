import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Star } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { getPropertyBySlug, getSimilarProperties, type PropertyDetail } from "@/services/property.service";
import { getPropertyReviewDetail } from "@/services/review.service";
import { getOwnerBadgeStats } from "@/services/partner/property.service";
import { PARTNER_BADGE_DEFINITIONS } from "@/lib/badges";
import { format } from "date-fns";
import { PropertyGallery } from "@/components/property/property-gallery";
import { AmenitiesGrid } from "@/components/property/amenities-grid";
import { RoomSelector } from "@/components/property/room-selector";
import { ReviewsSection } from "@/components/property/reviews-section";
import { PropertyMap } from "@/components/property/property-map";
import { SimilarProperties } from "@/components/property/similar-properties";
import { WishlistButton } from "@/components/property/wishlist-button";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";
import { reviewScoreLabel } from "@/utils/reviews";
import { siteConfig } from "@/config/site";
import { buildAggregateRating, buildOffer, buildReview } from "@/lib/seo/json-ld";
import { JsonLd } from "@/lib/seo/json-ld-script";
import { canonicalAlternates } from "@/lib/seo/metadata";

/**
 * Below-the-fold and its own independent query — streamed in behind a
 * Suspense boundary instead of blocking the rest of the page (gallery,
 * rooms, reviews) on it. Takes just the fields getSimilarProperties needs,
 * not the whole PropertyDetail, so its own re-render doesn't depend on
 * anything above.
 */
async function SimilarPropertiesSection({ property }: { property: Pick<PropertyDetail, "id" | "cityId" | "propertyType"> }) {
  const similarProperties = await getSimilarProperties(property);
  return <SimilarProperties properties={similarProperties} />;
}

function SimilarPropertiesSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="animate-pulse space-y-2">
          <div className="h-40 rounded-xl bg-muted" />
          <div className="h-4 w-2/3 rounded bg-muted" />
          <div className="h-4 w-1/3 rounded bg-muted" />
        </div>
      ))}
    </div>
  );
}

// ISR — this page has no per-request/session dependency (the wishlist
// heart button fetches its own auth-dependent state client-side, see
// wishlist-button.tsx, precisely so this page doesn't need to be dynamic).
// Revalidated on-demand too: every partner/admin mutation that changes a
// property (reviewProperty, updateMyProperty, image/room/amenity changes,
// createReview via moderation, etc.) calls revalidatePath for this route.
export const revalidate = 300;

interface PropertyPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PropertyPageProps): Promise<Metadata> {
  const { slug } = await params;
  const property = await getPropertyBySlug(slug);
  if (!property) return {};

  const description = property.description ?? `Book ${property.name} in ${property.city.name}.`;

  return {
    title: property.name,
    description,
    alternates: canonicalAlternates(`/hotel/${property.slug}`),
    // og:image / twitter:image come from opengraph-image.tsx in this same
    // segment (a generated branded card with price/rating, not just the
    // raw cover photo) — no images field here to avoid a duplicate tag.
    openGraph: { title: property.name, description },
    twitter: { card: "summary_large_image", title: property.name, description },
  };
}

export default async function PropertyPage({ params }: PropertyPageProps) {
  const { slug } = await params;
  const property = await getPropertyBySlug(slug);
  if (!property) notFound();

  const [reviewDetail, ownerBadges] = await Promise.all([
    getPropertyReviewDetail(property.id),
    getOwnerBadgeStats(property.ownerId),
  ]);

  const roomPrices = property.rooms.map((room) => room.pricePerNight.toNumber());
  const lowestPrice = roomPrices.length > 0 ? Math.min(...roomPrices) : undefined;
  const currency = property.rooms[0]?.currency;

  const hotelJsonLd = {
    "@context": "https://schema.org",
    "@type": "Hotel",
    name: property.name,
    description: property.description ?? undefined,
    url: `${siteConfig.url}/hotel/${property.slug}`,
    image: property.images.map((image) => image.url),
    address: {
      "@type": "PostalAddress",
      streetAddress: property.address ?? undefined,
      addressLocality: property.city.name,
      addressCountry: property.country.name,
    },
    ...(property.latitude != null && property.longitude != null
      ? { geo: { "@type": "GeoCoordinates", latitude: property.latitude, longitude: property.longitude } }
      : {}),
    ...(property.starRating ? { starRating: { "@type": "Rating", ratingValue: property.starRating } } : {}),
    ...(reviewDetail.count > 0
      ? { aggregateRating: buildAggregateRating({ ratingValue: reviewDetail.average, reviewCount: reviewDetail.count }) }
      : {}),
    ...(reviewDetail.reviews.length > 0
      ? {
          review: reviewDetail.reviews.map((r) =>
            buildReview({
              author: r.reviewerName,
              rating: r.rating,
              headline: r.title ?? undefined,
              reviewBody: r.comment ?? undefined,
              datePublished: r.createdAt.toISOString(),
            }),
          ),
        }
      : {}),
    ...(lowestPrice !== undefined ? { priceRange: `${currency ?? ""} ${lowestPrice}+` } : {}),
    ...(property.rooms.length > 0
      ? {
          makesOffer: property.rooms.map((room) =>
            buildOffer({
              name: room.name,
              price: room.pricePerNight.toNumber(),
              priceCurrency: room.currency,
              url: `${siteConfig.url}/hotel/${property.slug}`,
            }),
          ),
        }
      : {}),
  };

  const rooms = property.rooms.map((room) => ({
    id: room.id,
    name: room.name,
    description: room.description,
    maxGuests: room.maxGuests,
    beds: room.beds,
    bathroomCount: room.bathroomCount,
    size: room.size,
    pricePerNight: room.pricePerNight.toNumber(),
    currency: room.currency,
    freeCancellation: room.freeCancellation,
    payAtProperty: room.payAtProperty,
    images: room.images,
  }));

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <JsonLd data={hotelJsonLd} />
      <Breadcrumbs
        items={[
          { name: property.city.name, path: `/search?destination=${encodeURIComponent(property.city.name)}` },
          { name: property.name, path: `/hotel/${property.slug}` },
        ]}
      />
      <div className="mt-4">
        <PropertyGallery images={property.images} propertyName={property.name} />
      </div>

      <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-[1fr_320px]">
        <div className="space-y-8">
          <div>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h1 className="font-display text-2xl font-bold sm:text-3xl">{property.name}</h1>
                <p className="mt-1 text-muted-foreground">
                  {property.address ? `${property.address}, ` : ""}
                  {property.city.name}, {property.country.name}
                </p>
              </div>
              <div className="flex items-center gap-3">
                {property.starRating ? (
                  <span className="flex items-center gap-1 text-sm text-muted-foreground">
                    <Star className="h-4 w-4 fill-gold text-gold" />
                    {property.starRating}-star
                  </span>
                ) : null}
                {reviewDetail.count > 0 ? (
                  <span className="flex items-center gap-2">
                    <span className="rounded-md bg-primary-600 px-2 py-1 text-sm font-semibold text-white">
                      {reviewDetail.average.toFixed(1)}
                    </span>
                    <span className="text-sm text-muted-foreground">
                      {reviewScoreLabel(reviewDetail.average)} ({reviewDetail.count})
                    </span>
                  </span>
                ) : null}
                <WishlistButton propertyId={property.id} className="border border-border" />
              </div>
            </div>
            {property.description ? (
              <p className="mt-4 whitespace-pre-line text-muted-foreground">
                {property.description}
              </p>
            ) : null}
          </div>

          <Separator />

          <div>
            <h2 className="font-display text-xl font-semibold">Amenities</h2>
            <div className="mt-4">
              <AmenitiesGrid amenities={property.amenities.map((pa) => pa.amenity)} />
            </div>
          </div>

          <Separator />

          <div>
            <h2 className="font-display text-xl font-semibold">Choose your room</h2>
            <div className="mt-4">
              <RoomSelector rooms={rooms} />
            </div>
          </div>

          <Separator />

          <ReviewsSection detail={reviewDetail} />

          <Separator />

          <PropertyMap
            address={property.address}
            cityName={property.city.name}
            countryName={property.country.name}
            latitude={property.latitude}
            longitude={property.longitude}
          />
        </div>

        <aside className="hidden lg:block">
          <div className="sticky top-24 space-y-4">
            <div className="rounded-xl border border-border bg-card p-4">
              <p className="text-sm font-medium">Hosted by {property.owner.firstName}</p>
              <div className="mt-2 flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary-100 text-sm font-semibold text-primary-700">
                  {property.owner.avatar ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={property.owner.avatar} alt={property.owner.firstName} className="h-full w-full object-cover" />
                  ) : (
                    property.owner.firstName.charAt(0)
                  )}
                </div>
                <div>
                  <p className="text-sm font-medium">
                    {property.owner.firstName} {property.owner.lastName.charAt(0)}.
                  </p>
                  <p className="text-xs text-muted-foreground">Hosting since {format(property.owner.createdAt, "yyyy")}</p>
                </div>
              </div>
              {ownerBadges.length > 0 ? (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {ownerBadges.map((badgeId) => (
                    <Badge key={badgeId} title={PARTNER_BADGE_DEFINITIONS[badgeId].description}>
                      {PARTNER_BADGE_DEFINITIONS[badgeId].label}
                    </Badge>
                  ))}
                </div>
              ) : null}
            </div>

            <div className="rounded-xl border border-border bg-card p-4">
              <p className="text-sm font-medium">Have a question?</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {property.phone ?? property.email ?? "Contact details available after booking."}
              </p>
            </div>
          </div>
        </aside>
      </div>

      <Separator className="my-10" />

      <Suspense fallback={<SimilarPropertiesSkeleton />}>
        <SimilarPropertiesSection property={property} />
      </Suspense>
    </div>
  );
}
