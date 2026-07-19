import type { Metadata } from "next";
import { getCountriesWithCities } from "@/services/admin/property.service";
import { PartnerPropertyForm } from "@/features/partner/components/property-form";

export const metadata: Metadata = { title: "Add property" };
export const dynamic = "force-dynamic";

export default async function NewPartnerPropertyPage() {
  const countries = await getCountriesWithCities();

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">Add a property</h1>
        <p className="text-sm text-muted-foreground">
          Start with the basics — you can add photos, rooms, and availability next.
        </p>
      </div>
      <PartnerPropertyForm countries={countries} />
    </div>
  );
}
