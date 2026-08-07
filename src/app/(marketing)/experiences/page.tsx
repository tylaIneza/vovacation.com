import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { Compass } from "lucide-react";
import { getActiveExperiences } from "@/services/experience.service";
import { getRegion, type DestinationRegion } from "@/utils/region";
import { formatCurrency } from "@/utils/currency";
import { EmptyState } from "@/components/ui/empty-state";
import { canonicalAlternates } from "@/lib/seo/metadata";

export const metadata: Metadata = {
  title: "Experiences",
  description: "Book tours, cooking classes, and local experiences alongside your stay.",
  alternates: canonicalAlternates("/experiences"),
};
// ISR — public, no session dependency. admin/experience.actions.ts revalidatePaths this on write.
export const revalidate = 600;

const CATEGORY_LABELS: Record<string, string> = {
  CITY_TOUR: "City tour",
  COOKING_CLASS: "Cooking class",
  ADVENTURE: "Adventure",
  CULTURAL: "Cultural",
  WILDLIFE: "Wildlife",
  WELLNESS: "Wellness",
};

const REGION_ORDER: DestinationRegion[] = ["Rwanda", "African", "International"];

export default async function ExperiencesPage() {
  const experiences = await getActiveExperiences();

  const groups = REGION_ORDER.map((region) => ({
    region,
    experiences: experiences.filter((e) => getRegion(e.city.country.code) === region),
  })).filter((group) => group.experiences.length > 0);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="font-display text-2xl font-bold">Experiences</h1>
      <p className="mt-1 text-sm text-muted-foreground">Bookable activities and tours around the world.</p>

      {experiences.length === 0 ? (
        <EmptyState
          icon={Compass}
          title="No experiences available right now"
          description="Check back soon — new tours and activities are added regularly."
          className="mt-10"
        />
      ) : (
        <div className="mt-8 space-y-12">
          {groups.map((group) => (
            <section key={group.region}>
              <h2 className="font-display text-xl font-bold">{group.region}</h2>
              <div className="mt-4 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {group.experiences.map((experience) => (
                  <Link
                    key={experience.id}
                    href={`/experiences/${experience.slug}`}
                    className="group relative block h-56 overflow-hidden rounded-xl bg-muted shadow-sm outline-none transition-shadow duration-300 hover:shadow-lg focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    {experience.image ? (
                      <Image
                        src={experience.image}
                        alt={experience.title}
                        fill
                        sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="h-full w-full bg-gradient-to-br from-primary-200 to-gold-200" />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 p-4 text-white">
                      <p className="text-xs font-medium text-white/80">{CATEGORY_LABELS[experience.category]}</p>
                      <p className="font-display text-lg font-semibold">{experience.title}</p>
                      <p className="text-sm text-white/80">
                        {experience.city.name}, {experience.city.country.name} ·{" "}
                        {formatCurrency(experience.pricePerPerson.toNumber(), experience.currency)} / person
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
