import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Star } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { auth } from "@/lib/auth";
import { getPropertyBySlug, getSimilarProperties } from "@/services/property.service";
import { getPropertyReviewDetail } from "@/services/review.service";
import { isPropertyWishlisted } from "@/services/wishlist.service";
import { PropertyGallery } from "@/components/property/property-gallery";
import { AmenitiesGrid } from "@/components/property/amenities-grid";
import { RoomSelector } from "@/components/property/room-selector";
import { ReviewsSection } from "@/components/property/reviews-section";
import { PropertyMap } from "@/components/property/property-map";
import { SimilarProperties } from "@/components/property/similar-properties";
import { WishlistButton } from "@/components/property/wishlist-button";
import { reviewScoreLabel } from "@/utils/reviews";

export const dynamic = "force-dynamic";

interface PropertyPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PropertyPageProps): Promise<Metadata> {
  const { slug } = await params;
  const property = await getPropertyBySlug(slug);
  if (!property) return {};

  return {
    title: property.name,
    description: property.description ?? `Book ${property.name} in ${property.city.name}.`,
    openGraph: {
      title: property.name,
      description: property.description ?? undefined,
      images: property.images[0] ? [property.images[0].url] : undefined,
    },
  };
}

export default async function PropertyPage({ params }: PropertyPageProps) {
  const { slug } = await params;
  const property = await getPropertyBySlug(slug);
  if (!property) notFound();

  const session = await auth();
  const [reviewDetail, similarProperties, wishlisted] = await Promise.all([
    getPropertyReviewDetail(property.id),
    getSimilarProperties(property),
    session?.user ? isPropertyWishlisted(session.user.id, property.id) : Promise.resolve(false),
  ]);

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
      <PropertyGallery images={property.images} propertyName={property.name} />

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
                <WishlistButton
                  propertyId={property.id}
                  initialWishlisted={wishlisted}
                  isAuthenticated={Boolean(session?.user)}
                  className="border border-border"
                />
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
          />
        </div>

        <aside className="hidden lg:block">
          <div className="sticky top-24 rounded-xl border border-border bg-card p-4">
            <p className="text-sm font-medium">Have a question?</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {property.phone ?? property.email ?? "Contact details available after booking."}
            </p>
          </div>
        </aside>
      </div>

      <Separator className="my-10" />

      <SimilarProperties properties={similarProperties} />
    </div>
  );
}
