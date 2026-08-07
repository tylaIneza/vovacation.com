import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { AnimatedSection } from "./animated-section";
import { T, type MessagePath } from "@/components/i18n/t";
import { getFeaturedDeals } from "@/services/deal.service";
import type { DealCategory } from "@prisma/client";

const FALLBACK_OFFERS: { id: string; titlePath: MessagePath; descriptionPath: MessagePath; gradient: string; href: string }[] = [
  {
    id: "weekend",
    titlePath: "home.specialOffers.offer1Title",
    descriptionPath: "home.specialOffers.offer1Desc",
    gradient: "from-primary-600 to-primary-800",
    href: "/deals?type=weekend",
  },
  {
    id: "luxury",
    titlePath: "home.specialOffers.offer2Title",
    descriptionPath: "home.specialOffers.offer2Desc",
    gradient: "from-gold-600 to-primary-700",
    href: "/deals?type=luxury",
  },
  {
    id: "last-minute",
    titlePath: "home.specialOffers.offer3Title",
    descriptionPath: "home.specialOffers.offer3Desc",
    gradient: "from-green-600 to-green-800",
    href: "/deals?type=last-minute",
  },
];

const CATEGORY_GRADIENT: Record<DealCategory, string> = {
  WEEKEND: "from-primary-600 to-primary-800",
  LUXURY: "from-gold-600 to-primary-700",
  LAST_MINUTE: "from-green-600 to-green-800",
  SEASONAL: "from-primary-500 to-gold-600",
};

export async function SpecialOffers() {
  const deals = await getFeaturedDeals(3);

  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <AnimatedSection>
        <h2 className="font-display text-2xl font-bold sm:text-3xl">
          <T path="home.specialOffers.title" />
        </h2>
        <p className="mt-1 text-muted-foreground">
          <T path="home.specialOffers.subtitle" />
        </p>
      </AnimatedSection>
      <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-3">
        {deals.length > 0
          ? deals.map((deal, index) => (
              <AnimatedSection key={deal.id} delay={index * 0.05}>
                <Link
                  href={`/deals/${deal.slug}`}
                  className={`group relative block h-48 overflow-hidden rounded-xl bg-gradient-to-br p-6 text-white shadow-sm outline-none transition-shadow duration-300 hover:shadow-lg focus-visible:ring-3 focus-visible:ring-ring/50 ${CATEGORY_GRADIENT[deal.category]}`}
                >
                  {deal.discountPct ? (
                    <span className="inline-block rounded-full bg-white/20 px-2.5 py-1 text-xs font-semibold backdrop-blur-sm">
                      {deal.discountPct}% off
                    </span>
                  ) : null}
                  <p className="mt-3 font-display text-xl font-semibold">{deal.title}</p>
                  <p className="mt-2 max-w-[85%] text-sm text-white/85">{deal.property.name}</p>
                  <span className="absolute bottom-6 left-6 flex items-center gap-1.5 text-sm font-medium">
                    View deal
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </span>
                </Link>
              </AnimatedSection>
            ))
          : FALLBACK_OFFERS.map((offer, index) => (
              <AnimatedSection key={offer.id} delay={index * 0.05}>
                <Link
                  href={offer.href}
                  className={`group relative block h-48 overflow-hidden rounded-xl bg-gradient-to-br p-6 text-white shadow-sm outline-none transition-shadow duration-300 hover:shadow-lg focus-visible:ring-3 focus-visible:ring-ring/50 ${offer.gradient}`}
                >
                  <p className="font-display text-xl font-semibold">
                    <T path={offer.titlePath} />
                  </p>
                  <p className="mt-2 max-w-[85%] text-sm text-white/85">
                    <T path={offer.descriptionPath} />
                  </p>
                  <span className="absolute bottom-6 left-6 flex items-center gap-1.5 text-sm font-medium">
                    <T path="home.specialOffers.exploreLabel" />
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </span>
                </Link>
              </AnimatedSection>
            ))}
      </div>
    </section>
  );
}
