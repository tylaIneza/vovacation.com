import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { getMyProperties } from "@/services/partner/property.service";
import { getCountriesWithCities } from "@/services/admin/property.service";
import { PartnerPropertyForm } from "@/features/partner/components/property-form";

export const metadata: Metadata = { title: "Partner onboarding" };
export const dynamic = "force-dynamic";

export default async function PartnerOnboardingPage() {
  const session = await auth();
  const role = session?.user?.role;
  if (!session?.user || (role !== "HOTEL_OWNER" && role !== "ADMIN" && role !== "SUPER_ADMIN")) {
    redirect("/login?callbackUrl=/partner/onboarding");
  }

  const [properties, countries] = await Promise.all([
    getMyProperties(session.user.id),
    getCountriesWithCities(),
  ]);

  if (properties.length > 0) {
    redirect("/partner/dashboard/properties");
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 py-16 sm:px-6 lg:px-8">
      <div>
        <h1 className="font-display text-2xl font-bold">Let&apos;s list your first property</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Start with the basics. You&apos;ll add photos, amenities, rooms, and availability next,
          then submit it for Super Admin review before it goes live.
        </p>
      </div>
      <PartnerPropertyForm countries={countries} />
    </div>
  );
}
