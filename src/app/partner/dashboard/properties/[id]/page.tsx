import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import { Separator } from "@/components/ui/separator";
import { PropertyStatusBadge } from "@/components/admin/property-status-badge";
import { getMyPropertyById } from "@/services/partner/property.service";
import { getCountriesWithCities, getAllAmenities } from "@/services/admin/property.service";
import { PartnerPropertyForm } from "@/features/partner/components/property-form";
import { RoomManager } from "@/features/partner/components/room-manager";
import { ImageManager } from "@/features/partner/components/image-manager";
import { AmenityManager } from "@/features/partner/components/amenity-manager";
import { AvailabilityManager } from "@/features/partner/components/availability-manager";
import { PoliciesForm } from "@/features/partner/components/policies-form";
import { SubmitForReviewPanel } from "@/features/partner/components/submit-for-review-panel";

export const metadata: Metadata = { title: "Edit property" };
export const dynamic = "force-dynamic";

interface EditPartnerPropertyPageProps {
  params: Promise<{ id: string }>;
}

export default async function EditPartnerPropertyPage({ params }: EditPartnerPropertyPageProps) {
  const { id } = await params;
  const session = await auth();
  const [property, countries, allAmenities] = await Promise.all([
    getMyPropertyById(id, session!.user.id),
    getCountriesWithCities(),
    getAllAmenities(),
  ]);

  if (!property) notFound();

  return (
    <div className="max-w-3xl space-y-8">
      <div className="flex items-center gap-3">
        <h1 className="font-display text-2xl font-bold">{property.name}</h1>
        <PropertyStatusBadge status={property.status} />
      </div>

      <SubmitForReviewPanel
        propertyId={property.id}
        status={property.status}
        rejectionReason={property.rejectionReason}
      />

      <Separator />

      <section>
        <h2 className="font-display text-lg font-semibold">Details</h2>
        <div className="mt-4">
          <PartnerPropertyForm
            countries={countries}
            propertyId={property.id}
            defaultValues={{
              name: property.name,
              slug: property.slug,
              description: property.description ?? "",
              propertyType: property.propertyType,
              countryId: property.countryId,
              cityId: property.cityId,
              address: property.address ?? "",
              latitude: property.latitude ?? undefined,
              longitude: property.longitude ?? undefined,
              starRating: property.starRating ?? undefined,
              phone: property.phone ?? "",
              email: property.email ?? "",
            }}
          />
        </div>
      </section>

      <Separator />

      <section>
        <h2 className="font-display text-lg font-semibold">Photos</h2>
        <div className="mt-4">
          <ImageManager propertyId={property.id} images={property.images} />
        </div>
      </section>

      <Separator />

      <section>
        <h2 className="font-display text-lg font-semibold">Amenities</h2>
        <div className="mt-4">
          <AmenityManager
            propertyId={property.id}
            allAmenities={allAmenities}
            selectedIds={property.amenities.map((pa) => pa.amenityId)}
          />
        </div>
      </section>

      <Separator />

      <section>
        <h2 className="font-display text-lg font-semibold">Rooms</h2>
        <div className="mt-4">
          <RoomManager
            propertyId={property.id}
            rooms={property.rooms.map((room) => ({
              ...room,
              pricePerNight: room.pricePerNight.toNumber(),
            }))}
          />
        </div>
      </section>

      <Separator />

      <section>
        <h2 className="font-display text-lg font-semibold">Availability</h2>
        <p className="text-sm text-muted-foreground">
          Set open dates and unit counts so guests can actually book.
        </p>
        <div className="mt-4">
          <AvailabilityManager
            propertyId={property.id}
            rooms={property.rooms.map((room) => ({
              id: room.id,
              name: room.name,
              quantity: room.quantity,
              availability: room.availability,
              bookings: room.bookings,
            }))}
          />
        </div>
      </section>

      <Separator />

      <section>
        <h2 className="font-display text-lg font-semibold">Policies</h2>
        <div className="mt-4">
          <PoliciesForm
            propertyId={property.id}
            defaultValues={{
              checkInTime: property.checkInTime ?? "",
              checkOutTime: property.checkOutTime ?? "",
              cancellationTier: property.cancellationTier,
              cancellationPolicy: property.cancellationPolicy ?? "",
              paymentPolicy: property.paymentPolicy ?? "",
            }}
          />
        </div>
      </section>
    </div>
  );
}
