import type { Metadata } from "next";
import { getCountriesWithCities } from "@/services/admin/property.service";
import { PropertyForm } from "@/features/admin/components/property-form";

export const metadata: Metadata = { title: "New property" };
export const dynamic = "force-dynamic";

export default async function NewPropertyPage() {
  const countries = await getCountriesWithCities();

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">New property</h1>
        <p className="text-sm text-muted-foreground">
          Create the property first, then add rooms, images, and amenities.
        </p>
      </div>
      <PropertyForm countries={countries} />
    </div>
  );
}
