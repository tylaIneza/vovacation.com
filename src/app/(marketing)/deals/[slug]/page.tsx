import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { format } from "date-fns";
import { getActiveDeals, getDealBySlug } from "@/services/deal.service";
import { Button } from "@/components/ui/button";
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
  const deal = await getDealBySlug(slug);
  if (!deal) return { title: "Deal" };
  return {
    title: deal.title,
    description: deal.description ?? undefined,
    alternates: canonicalAlternates(`/deals/${deal.slug}`),
    // og:image / twitter:image come from opengraph-image.tsx in this same
    // segment — no images field here to avoid a duplicate tag.
    openGraph: { title: deal.title, description: deal.description ?? undefined },
    twitter: { card: "summary_large_image", title: deal.title, description: deal.description ?? undefined },
  };
}

// ISR — public, no session dependency. admin/deal.actions.ts revalidatePaths this on write.
export const revalidate = 600;

export default async function DealDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const deal = await getDealBySlug(slug);
  if (!deal) notFound();

  const otherDeals = (await getActiveDeals()).filter((d) => d.id !== deal.id).slice(0, 3);

  const cheapestRoom = deal.property.rooms[0];
  const dealUrl = `${siteConfig.url}/deals/${deal.slug}`;

  const dealJsonLd = cheapestRoom
    ? {
        "@context": "https://schema.org",
        "@type": "Product",
        name: deal.title,
        description: deal.description ?? undefined,
        image: deal.image ?? undefined,
        url: dealUrl,
        offers: buildOffer({
          name: deal.property.name,
          price: deal.discountPct
            ? Math.round(cheapestRoom.pricePerNight.toNumber() * (1 - deal.discountPct / 100) * 100) / 100
            : cheapestRoom.pricePerNight.toNumber(),
          priceCurrency: cheapestRoom.currency,
          url: `${siteConfig.url}/hotel/${deal.property.slug}`,
          validThrough: deal.endDate?.toISOString(),
        }),
      }
    : null;

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      {dealJsonLd ? <JsonLd data={dealJsonLd} /> : null}
      <Breadcrumbs items={[{ name: deal.title, path: `/deals/${deal.slug}` }]} />

      {deal.image ? (
        <div className="relative mt-4 h-64 w-full overflow-hidden rounded-xl">
          <Image src={deal.image} alt={deal.title} fill sizes="768px" className="object-cover" priority />
        </div>
      ) : null}

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <h1 className="font-display text-2xl font-bold sm:text-3xl">{deal.title}</h1>
        {deal.discountPct ? (
          <span className="rounded-full bg-primary-50 px-3 py-1 text-sm font-semibold text-primary-700">
            {deal.discountPct}% off
          </span>
        ) : null}
      </div>

      <p className="mt-2 text-muted-foreground">
        <Link href={`/hotel/${deal.property.slug}`} className="font-medium text-foreground hover:underline">
          {deal.property.name}
        </Link>{" "}
        · {deal.property.city.name}, {deal.property.city.country.name}
      </p>

      {deal.startDate && deal.endDate ? (
        <p className="mt-1 text-sm text-muted-foreground">
          Valid {format(deal.startDate, "MMM d")} – {format(deal.endDate, "MMM d, yyyy")}
        </p>
      ) : null}

      {deal.description ? <p className="mt-6 text-muted-foreground">{deal.description}</p> : null}

      <Button asChild size="lg" className="mt-8">
        <Link href={`/hotel/${deal.property.slug}`}>Book this stay</Link>
      </Button>

      {otherDeals.length > 0 ? (
        <div className="mt-12">
          <h2 className="font-display text-xl font-semibold">More deals</h2>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
            {otherDeals.map((other) => (
              <Link
                key={other.id}
                href={`/deals/${other.slug}`}
                className="rounded-xl border border-border p-4 transition-colors hover:border-primary-300"
              >
                <p className="font-medium text-foreground">{other.title}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {other.property.city.name}
                  {other.discountPct ? ` · ${other.discountPct}% off` : ""}
                </p>
              </Link>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
