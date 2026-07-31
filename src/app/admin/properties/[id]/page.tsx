import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Separator } from "@/components/ui/separator";
import { PropertyStatusBadge } from "@/components/admin/property-status-badge";
import { PropertyRowActions } from "@/components/admin/property-row-actions";
import {
  getAdminPropertyById,
  getCountriesWithCities,
  getAllAmenities,
} from "@/services/admin/property.service";
import { PropertyForm } from "@/features/admin/components/property-form";
import { RoomManager } from "@/features/admin/components/room-manager";
import { ImageManager } from "@/features/admin/components/image-manager";
import { AmenityManager } from "@/features/admin/components/amenity-manager";

export const metadata: Metadata = { title: "Edit property" };
export const dynamic = "force-dynamic";

interface EditPropertyPageProps {
  params: Promise<{ id: string }>;
}

export default async function EditPropertyPage({ params }: EditPropertyPageProps) {
  const { id } = await params;
  const [property, countries, allAmenities] = await Promise.all([
    getAdminPropertyById(id),
    getCountriesWithCities(),
    getAllAmenities(),
  ]);

  if (!property) notFound();

  return (
    <div className="max-w-3xl space-y-8">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h1 className="font-display text-2xl font-bold">{property.name}</h1>
          <PropertyStatusBadge status={property.status} />
        </div>
        <PropertyRowActions propertyId={property.id} featured={property.featured} status={property.status} />
      </div>

      <section>
        <h2 className="font-display text-lg font-semibold">Details</h2>
        <div className="mt-4">
          <PropertyForm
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
        <h2 className="font-display text-lg font-semibold">Amenities</h2>
        <div className="mt-4">
          <AmenityManager
            propertyId={property.id}
            allAmenities={allAmenities}
            selectedIds={property.amenities.map((pa) => pa.amenityId)}
          />
        </div>
      </section>
    </div>
  );
}
