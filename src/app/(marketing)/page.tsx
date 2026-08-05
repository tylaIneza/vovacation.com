import type { Metadata } from "next";
import { Suspense } from "react";
import { T } from "@/components/i18n/t";
import { HeroSearchBar } from "@/components/search/hero-search-bar";
import { HeroBubbles } from "@/components/home/hero-bubbles";
import { PopularDestinations } from "@/components/home/popular-destinations";
import { FeaturedStays } from "@/components/home/featured-stays";
import { JourneyHighlights } from "@/components/home/journey-highlights";
import { SpecialOffers } from "@/components/home/special-offers";
import { TrustHighlights } from "@/components/home/trust-highlights";
import { Newsletter } from "@/components/home/newsletter";
import { getPopularDestinations, getSearchableDestinations } from "@/services/destination.service";
import { canonicalAlternates } from "@/lib/seo/metadata";

// Everything else (title/description/OG/twitter) already comes from the
// root layout's defaults — this only needs to add the canonical/hreflang
// the layout can't set for a specific path.
export const metadata: Metadata = { alternates: canonicalAlternates("/") };

// ISR — no session/request dependency (the header's auth state is read
// client-side via useSession, not server-rendered here). Content changes
// only via admin actions, which revalidatePath("/") on write.
export const revalidate = 3600;

export default async function HomePage() {
  const [popularDestinations, searchableDestinations] = await Promise.all([
    getPopularDestinations(12),
    getSearchableDestinations(),
  ]);
  // Cities with real bookable properties first (guaranteed to return
  // results), then any curated "popular" destinations not already covered.
  const destinationOptions = [
    ...new Set([
      ...searchableDestinations,
      ...popularDestinations.map((d) => `${d.cityName}, ${d.countryName}`),
    ]),
  ];

  return (
    <>
      <section className="relative overflow-hidden bg-gradient-to-b from-primary-300 via-primary-500 to-primary-700">
        {/* soft ambient light glows for depth, not a flat color */}
        <div
          aria-hidden
          className="pointer-events-none absolute -top-24 -left-20 h-96 w-96 rounded-full bg-white/25 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute top-1/3 -right-16 h-[26rem] w-[26rem] rounded-full bg-gold-300/20 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-32 left-1/4 h-[28rem] w-[28rem] rounded-full bg-green-400/20 blur-3xl"
        />

        <HeroBubbles />

        <div className="relative z-10 mx-auto flex max-w-7xl flex-col items-center px-4 py-16 text-center sm:px-6 sm:py-20 lg:px-8 lg:py-24">
          <h1 className="animate-fade-up font-display text-4xl font-bold text-white drop-shadow-sm sm:text-5xl lg:text-6xl">
            <T path="hero.headline" />
          </h1>
          <p
            className="animate-fade-up mt-4 max-w-2xl text-lg text-white/90"
            style={{ animationDelay: "0.1s" }}
          >
            <T path="hero.subtext" />
          </p>
          <div className="animate-fade-up mt-8 w-full max-w-4xl" style={{ animationDelay: "0.2s" }}>
            <HeroSearchBar destinations={destinationOptions.length > 0 ? destinationOptions : undefined} />
          </div>
        </div>
      </section>

      <Suspense fallback={null}>
        <PopularDestinations />
      </Suspense>

      <Suspense fallback={null}>
        <FeaturedStays />
      </Suspense>

      <JourneyHighlights />

      <Suspense fallback={null}>
        <SpecialOffers />
      </Suspense>
      <TrustHighlights />
      <Newsletter />
    </>
  );
}
