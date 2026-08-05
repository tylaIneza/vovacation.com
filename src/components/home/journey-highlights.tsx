import { Compass, Building2, Route, Heart, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { AnimatedSection } from "./animated-section";
import { T, type MessagePath } from "@/components/i18n/t";

interface HighlightCard {
  id: string;
  icon: LucideIcon;
  titlePath: MessagePath;
  descriptionPath: MessagePath;
  iconWrap: string;
  hoverBorder: string;
  accentBar: string;
}

const CARDS: HighlightCard[] = [
  {
    id: "discover",
    icon: Compass,
    titlePath: "home.journeyHighlights.card1Title",
    descriptionPath: "home.journeyHighlights.card1Desc",
    iconWrap: "bg-primary-50 text-primary-600",
    hoverBorder: "hover:border-primary-300",
    accentBar: "bg-primary-500",
  },
  {
    id: "stay",
    icon: Building2,
    titlePath: "home.journeyHighlights.card2Title",
    descriptionPath: "home.journeyHighlights.card2Desc",
    iconWrap: "bg-green-50 text-green-600",
    hoverBorder: "hover:border-green-300",
    accentBar: "bg-green-500",
  },
  {
    id: "journey",
    icon: Route,
    titlePath: "home.journeyHighlights.card3Title",
    descriptionPath: "home.journeyHighlights.card3Desc",
    iconWrap: "bg-gold-100 text-gold-700",
    hoverBorder: "hover:border-gold-300",
    accentBar: "bg-gold-500",
  },
  {
    id: "memories",
    icon: Heart,
    titlePath: "home.journeyHighlights.card4Title",
    descriptionPath: "home.journeyHighlights.card4Desc",
    iconWrap: "bg-gradient-to-br from-primary-100 to-gold-100 text-primary-700",
    hoverBorder: "hover:border-gold-300",
    accentBar: "bg-gradient-to-r from-primary-500 to-gold-500",
  },
];

export function JourneyHighlights() {
  return (
    <section className="relative overflow-hidden border-y border-border bg-gradient-to-b from-primary-50/50 via-background to-background">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-20 right-0 h-72 w-72 rounded-full bg-gold-200/25 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-green-200/25 blur-3xl"
      />

      <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <AnimatedSection className="mx-auto max-w-2xl text-center">
          <h2 className="font-display text-2xl font-bold sm:text-3xl">
            <T path="home.journeyHighlights.title" />
          </h2>
          <p className="mt-3 text-muted-foreground">
            <T path="home.journeyHighlights.subtitle" />
          </p>
        </AnimatedSection>

        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {CARDS.map((card, index) => (
            <AnimatedSection key={card.id} delay={index * 0.08} className="h-full">
              <div
                className={cn(
                  "group relative h-full overflow-hidden rounded-2xl border border-border bg-card p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg",
                  card.hoverBorder,
                )}
              >
                <div
                  className={cn(
                    "flex h-12 w-12 items-center justify-center rounded-full transition-transform duration-300 group-hover:scale-110",
                    card.iconWrap,
                  )}
                >
                  <card.icon className="h-6 w-6" />
                </div>
                <h3 className="mt-5 font-display text-lg font-semibold">
                  <T path={card.titlePath} />
                </h3>
                <p className="mt-2 text-sm text-muted-foreground">
                  <T path={card.descriptionPath} />
                </p>
                <span
                  className={cn(
                    "absolute inset-x-6 bottom-0 h-0.5 origin-left scale-x-0 rounded-full transition-transform duration-300 group-hover:scale-x-100",
                    card.accentBar,
                  )}
                />
              </div>
            </AnimatedSection>
          ))}
        </div>
      </div>
    </section>
  );
}
