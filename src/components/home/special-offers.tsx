import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { AnimatedSection } from "./animated-section";

const OFFERS = [
  {
    title: "Weekend deals",
    description: "Short escapes with up to 20% off Friday–Sunday stays.",
    gradient: "from-primary-600 to-primary-800",
    href: "/deals?type=weekend",
  },
  {
    title: "Luxury offers",
    description: "Save on 5-star resorts and suites, hand-picked by our team.",
    gradient: "from-gold-600 to-primary-700",
    href: "/deals?type=luxury",
  },
  {
    title: "Last-minute deals",
    description: "Book within the next 48 hours and save on select stays.",
    gradient: "from-green-600 to-green-800",
    href: "/deals?type=last-minute",
  },
];

export function SpecialOffers() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <AnimatedSection>
        <h2 className="font-display text-2xl font-bold sm:text-3xl">Special offers</h2>
        <p className="mt-1 text-muted-foreground">Limited-time savings on stays worldwide.</p>
      </AnimatedSection>
      <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-3">
        {OFFERS.map((offer, index) => (
          <AnimatedSection key={offer.title} delay={index * 0.05}>
            <Link
              href={offer.href}
              className={`group relative block h-48 overflow-hidden rounded-xl bg-gradient-to-br p-6 text-white ${offer.gradient}`}
            >
              <p className="font-display text-xl font-semibold">{offer.title}</p>
              <p className="mt-2 max-w-[85%] text-sm text-white/85">{offer.description}</p>
              <span className="absolute bottom-6 left-6 flex items-center gap-1.5 text-sm font-medium">
                Explore
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </span>
            </Link>
          </AnimatedSection>
        ))}
      </div>
    </section>
  );
}
