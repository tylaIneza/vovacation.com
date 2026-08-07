"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, Tag } from "lucide-react";
import type { PublicDeal } from "@/services/deal.service";
import type { DealCategory } from "@prisma/client";
import { EmptyState } from "@/components/ui/empty-state";

const TYPE_TO_CATEGORY: Record<string, DealCategory> = {
  weekend: "WEEKEND",
  luxury: "LUXURY",
  "last-minute": "LAST_MINUTE",
  seasonal: "SEASONAL",
};

const CATEGORY_META: Record<DealCategory, { label: string; gradient: string }> = {
  WEEKEND: { label: "Weekend getaways", gradient: "from-primary-600 to-primary-800" },
  LUXURY: { label: "Luxury escapes", gradient: "from-gold-600 to-primary-700" },
  LAST_MINUTE: { label: "Last-minute deals", gradient: "from-green-600 to-green-800" },
  SEASONAL: { label: "Seasonal deals", gradient: "from-primary-500 to-gold-600" },
};

function DealCard({ deal }: { deal: PublicDeal }) {
  const gradient = CATEGORY_META[deal.category].gradient;
  return (
    <Link
      href={`/deals/${deal.slug}`}
      className={`group relative block h-52 overflow-hidden rounded-xl bg-gradient-to-br p-6 text-white shadow-sm outline-none transition-shadow duration-300 hover:shadow-lg focus-visible:ring-3 focus-visible:ring-ring/50 ${gradient}`}
      style={deal.image ? { backgroundImage: `url(${deal.image})`, backgroundSize: "cover", backgroundPosition: "center" } : undefined}
    >
      <div className="absolute inset-0 bg-black/30" />
      <div className="relative">
        {deal.discountPct ? (
          <span className="inline-block rounded-full bg-white/20 px-2.5 py-1 text-xs font-semibold backdrop-blur-sm">
            {deal.discountPct}% off
          </span>
        ) : null}
        <p className="mt-3 font-display text-xl font-semibold">{deal.title}</p>
        <p className="mt-1 text-sm text-white/85">
          {deal.property.name} · {deal.property.city.name}, {deal.property.city.country.name}
        </p>
        <span className="absolute bottom-0 left-0 flex items-center gap-1.5 text-sm font-medium">
          View deal
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
        </span>
      </div>
    </Link>
  );
}

/**
 * Reads ?type= client-side (useSearchParams here doesn't force server-side
 * dynamic rendering the way reading `searchParams` in the page itself
 * would — see deals/page.tsx) so the page stays statically ISR'd and
 * category filtering happens instantly, no server round-trip.
 */
export function DealsGrid({ allDeals }: { allDeals: PublicDeal[] }) {
  const searchParams = useSearchParams();
  const type = searchParams.get("type");
  const category = type ? TYPE_TO_CATEGORY[type] : undefined;

  if (category) {
    const deals = allDeals.filter((d) => d.category === category);
    return (
      <div>
        <h1 className="font-display text-2xl font-bold">{CATEGORY_META[category].label}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {deals.length} deal{deals.length === 1 ? "" : "s"} available
        </p>
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {deals.map((deal) => (
            <DealCard key={deal.id} deal={deal} />
          ))}
        </div>
        {deals.length === 0 ? (
          <EmptyState
            icon={Tag}
            title="No active deals in this category"
            description="Check back soon, or browse all deals instead."
            action={{ label: "View all deals", href: "/deals" }}
            className="mt-10"
          />
        ) : null}
      </div>
    );
  }

  const byCategory = (Object.keys(CATEGORY_META) as DealCategory[]).map((cat) => ({
    category: cat,
    deals: allDeals.filter((d) => d.category === cat),
  }));

  return (
    <div>
      <h1 className="font-display text-2xl font-bold">Deals</h1>
      <p className="mt-1 text-sm text-muted-foreground">Merchandised promotions across our properties.</p>

      {allDeals.length === 0 ? (
        <EmptyState
          icon={Tag}
          title="No active deals right now"
          description="Check back soon, or browse all our stays instead."
          action={{ label: "Browse stays", href: "/search" }}
          className="mt-10"
        />
      ) : (
        <div className="mt-8 space-y-12">
          {byCategory
            .filter((group) => group.deals.length > 0)
            .map((group) => (
              <section key={group.category}>
                <h2 className="font-display text-xl font-bold">{CATEGORY_META[group.category].label}</h2>
                <div className="mt-4 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {group.deals.map((deal) => (
                    <DealCard key={deal.id} deal={deal} />
                  ))}
                </div>
              </section>
            ))}
        </div>
      )}
    </div>
  );
}
