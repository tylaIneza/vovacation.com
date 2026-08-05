import { BadgeDollarSign, BadgeCheck, HeadphonesIcon, ShieldCheck, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { AnimatedSection } from "./animated-section";
import { T, type MessagePath } from "@/components/i18n/t";

interface Highlight {
  id: string;
  icon: LucideIcon;
  titlePath: MessagePath;
  descriptionPath: MessagePath;
  accent: string;
}

const HIGHLIGHTS: Highlight[] = [
  {
    id: "price",
    icon: BadgeDollarSign,
    titlePath: "home.trustHighlights.item1Title",
    descriptionPath: "home.trustHighlights.item1Desc",
    accent: "text-gold-300",
  },
  {
    id: "payments",
    icon: ShieldCheck,
    titlePath: "home.trustHighlights.item2Title",
    descriptionPath: "home.trustHighlights.item2Desc",
    accent: "text-white",
  },
  {
    id: "verified",
    icon: BadgeCheck,
    titlePath: "home.trustHighlights.item3Title",
    descriptionPath: "home.trustHighlights.item3Desc",
    accent: "text-green-200",
  },
  {
    id: "support",
    icon: HeadphonesIcon,
    titlePath: "home.trustHighlights.item4Title",
    descriptionPath: "home.trustHighlights.item4Desc",
    accent: "text-gold-200",
  },
];

export function TrustHighlights() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <AnimatedSection>
        <div className="relative overflow-hidden rounded-3xl border border-primary-800/50 bg-gradient-to-br from-primary-700 via-primary-600 to-green-700 px-6 py-12 shadow-xl sm:px-10 sm:py-16">
          <div
            aria-hidden
            className="pointer-events-none absolute -top-24 -left-16 h-72 w-72 rounded-full bg-white/10 blur-3xl"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -bottom-24 -right-10 h-80 w-80 rounded-full bg-gold-300/15 blur-3xl"
          />

          <div className="relative mx-auto max-w-2xl text-center">
            <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">
              <T path="home.trustHighlights.title" />
            </h2>
            <p className="mt-3 text-white/80">
              <T path="home.trustHighlights.subtitle" />
            </p>
          </div>

          <div className="relative mt-10 grid grid-cols-1 gap-y-10 sm:grid-cols-2 sm:gap-x-6 sm:divide-x sm:divide-white/15 lg:grid-cols-4">
            {HIGHLIGHTS.map((item, index) => (
              <AnimatedSection key={item.id} delay={index * 0.05} className="h-full">
                <div className="group flex h-full flex-col items-center gap-3 rounded-2xl px-4 py-2 text-center transition-colors duration-300 hover:bg-white/5">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/10 ring-1 ring-white/15 transition-transform duration-300 group-hover:scale-110">
                    <item.icon className={cn("h-6 w-6", item.accent)} />
                  </div>
                  <p className="font-display font-semibold text-white">
                    <T path={item.titlePath} />
                  </p>
                  <p className="text-sm text-white/75">
                    <T path={item.descriptionPath} />
                  </p>
                </div>
              </AnimatedSection>
            ))}
          </div>
        </div>
      </AnimatedSection>
    </section>
  );
}
