import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { getActiveExperiences, getExperienceBySlug } from "@/services/experience.service";
import { ExperienceBookingWidget } from "@/features/experiences/components/experience-booking-widget";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";
import { siteConfig } from "@/config/site";
import { buildOffer } from "@/lib/seo/json-ld";
import { JsonLd } from "@/lib/seo/json-ld-script";
import { canonicalAlternates } from "@/lib/seo/metadata";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const experience = await getExperienceBySlug(slug);
  if (!experience) return { title: "Experience" };

  return {
    title: experience.title,
    description: experience.description ?? undefined,
    alternates: canonicalAlternates(`/experiences/${experience.slug}`),
    // og:image / twitter:image come from opengraph-image.tsx in this same
    // segment — no images field here to avoid a duplicate tag.
    openGraph: { title: experience.title, description: experience.description ?? undefined },
    twitter: { card: "summary_large_image", title: experience.title, description: experience.description ?? undefined },
  };
}

// ISR — public, no session dependency. Shorter window than the plain list
// pages (300s, matching hotel/[slug]) since this shows near-real-time
// bookable-slot capacity; createExperienceBooking still re-validates
// availability server-side regardless (assertExperienceSlotAvailableTx), so
// a stale "spots left" number can only ever produce a clear rejection at
// submit, never an actual overbook.
export const revalidate = 300;

const CATEGORY_LABELS: Record<string, string> = {
  CITY_TOUR: "City tour",
  COOKING_CLASS: "Cooking class",
  ADVENTURE: "Adventure",
  CULTURAL: "Cultural",
  WILDLIFE: "Wildlife",
  WELLNESS: "Wellness",
};

export default async function ExperienceDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const experience = await getExperienceBySlug(slug);
  if (!experience) notFound();

  const allOtherExperiences = (await getActiveExperiences()).filter((e) => e.id !== experience.id);
  const sameCityExperiences = allOtherExperiences.filter((e) => e.cityId === experience.cityId);
  const otherExperiences = (sameCityExperiences.length > 0 ? sameCityExperiences : allOtherExperiences).slice(0, 3);

  const coverImage = experience.images[0]?.url ?? experience.image;
  // Whether any slot is actually bookable — the booking widget re-checks
  // per-slot remaining capacity itself; this is just the schema.org
  // in-stock/sold-out signal, not a seat count.
  const hasAvailability = experience.availability.some((slot) => !slot.isBlocked);

  const experienceJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: experience.title,
    description: experience.description ?? undefined,
    image: coverImage ?? undefined,
    url: `${siteConfig.url}/experiences/${experience.slug}`,
    offers: buildOffer({
      price: experience.pricePerPerson.toNumber(),
      priceCurrency: experience.currency,
      availability: hasAvailability ? "InStock" : "SoldOut",
      url: `${siteConfig.url}/experiences/${experience.slug}`,
    }),
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <JsonLd data={experienceJsonLd} />
      <Breadcrumbs items={[{ name: experience.title, path: `/experiences/${experience.slug}` }]} />

      <div className="relative mt-4 h-72 w-full overflow-hidden rounded-xl bg-muted">
        {coverImage ? (
          <Image src={coverImage} alt={experience.title} fill sizes="960px" className="object-cover" priority />
        ) : (
          <div className="h-full w-full bg-gradient-to-br from-primary-200 to-gold-200" />
        )}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-[1fr_320px]">
        <div>
          <p className="text-sm font-medium text-muted-foreground">{CATEGORY_LABELS[experience.category]}</p>
          <h1 className="mt-1 font-display text-2xl font-bold sm:text-3xl">{experience.title}</h1>
          <p className="mt-2 text-muted-foreground">
            {experience.city.name}, {experience.city.country.name}
            {experience.durationMinutes ? ` · ${experience.durationMinutes} min` : ""} · up to{" "}
            {experience.maxParticipants} participants
          </p>
          {experience.description ? <p className="mt-6 text-muted-foreground">{experience.description}</p> : null}
        </div>

        <ExperienceBookingWidget
          experienceId={experience.id}
          slug={experience.slug}
          pricePerPerson={experience.pricePerPerson.toNumber()}
          currency={experience.currency}
          slots={experience.availability.map((slot) => ({
            id: slot.id,
            date: slot.date.toISOString(),
            timeSlot: slot.timeSlot,
            maxParticipants: slot.maxParticipants,
          }))}
        />
      </div>

      {otherExperiences.length > 0 ? (
        <div className="mt-12">
          <h2 className="font-display text-xl font-semibold">
            {sameCityExperiences.length > 0 ? `More experiences in ${experience.city.name}` : "Other experiences"}
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
            {otherExperiences.map((other) => (
              <Link
                key={other.id}
                href={`/experiences/${other.slug}`}
                className="rounded-xl border border-border p-4 transition-colors hover:border-primary-300"
              >
                <p className="font-medium text-foreground">{other.title}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {other.city.name} · From {other.currency} {other.pricePerPerson.toNumber()}/person
                </p>
              </Link>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
