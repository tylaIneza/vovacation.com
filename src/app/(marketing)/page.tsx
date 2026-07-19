import { Suspense } from "react";
import { HeroSearchBar } from "@/components/search/hero-search-bar";
import { PopularDestinations } from "@/components/home/popular-destinations";
import { FeaturedStays } from "@/components/home/featured-stays";
import { SpecialOffers } from "@/components/home/special-offers";
import { TrustHighlights } from "@/components/home/trust-highlights";
import { Newsletter } from "@/components/home/newsletter";

export const dynamic = "force-dynamic";

export default function HomePage() {
  return (
    <>
      <section className="relative overflow-hidden bg-gradient-to-br from-primary-700 via-primary-600 to-green-700">
        <div
          aria-hidden
          className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(250,210,1,0.25),transparent_55%)]"
        />
        <div className="relative mx-auto flex max-w-7xl flex-col items-center px-4 py-24 text-center sm:px-6 sm:py-32 lg:px-8">
          <h1 className="animate-fade-up font-display text-4xl font-bold text-white sm:text-5xl lg:text-6xl">
            Find your perfect stay anywhere in the world
          </h1>
          <p
            className="animate-fade-up mt-4 max-w-xl text-lg text-white/90"
            style={{ animationDelay: "0.1s" }}
          >
            Search, compare, and book hotels, resorts, and homes worldwide — at prices you can
            trust.
          </p>
          <div className="animate-fade-up mt-8 w-full" style={{ animationDelay: "0.2s" }}>
            <HeroSearchBar />
          </div>
        </div>
      </section>

      <Suspense fallback={null}>
        <PopularDestinations />
      </Suspense>

      <Suspense fallback={null}>
        <FeaturedStays />
      </Suspense>

      <SpecialOffers />
      <TrustHighlights />
      <Newsletter />
    </>
  );
}
