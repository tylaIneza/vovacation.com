import { BadgeDollarSign, BadgeCheck, HeadphonesIcon, ShieldCheck } from "lucide-react";
import { AnimatedSection } from "./animated-section";

const HIGHLIGHTS = [
  {
    icon: BadgeDollarSign,
    title: "Best price guarantee",
    description: "Find it cheaper elsewhere and we'll match the price.",
  },
  {
    icon: ShieldCheck,
    title: "Secure payments",
    description: "Your payment details are encrypted and never stored by us.",
  },
  {
    icon: BadgeCheck,
    title: "Verified properties",
    description: "Every property is reviewed by our team before it goes live.",
  },
  {
    icon: HeadphonesIcon,
    title: "24/7 support",
    description: "Real humans, ready to help before, during, and after your trip.",
  },
];

export function TrustHighlights() {
  return (
    <section className="border-t border-border bg-surface">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <AnimatedSection>
          <h2 className="font-display text-2xl font-bold sm:text-3xl">Why choose VOVACATION</h2>
        </AnimatedSection>
        <div className="mt-8 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {HIGHLIGHTS.map((item, index) => (
            <AnimatedSection key={item.title} delay={index * 0.05} className="flex gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary-50 text-primary">
                <item.icon className="h-5 w-5" />
              </div>
              <div>
                <p className="font-medium">{item.title}</p>
                <p className="mt-1 text-sm text-muted-foreground">{item.description}</p>
              </div>
            </AnimatedSection>
          ))}
        </div>
      </div>
    </section>
  );
}
