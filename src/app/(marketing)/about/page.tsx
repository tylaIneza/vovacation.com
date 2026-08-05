import type { Metadata } from "next";
import { Globe2, ShieldCheck, Heart } from "lucide-react";
import { canonicalAlternates } from "@/lib/seo/metadata";

export const metadata: Metadata = { title: "About VOVACATION", alternates: canonicalAlternates("/about") };

const VALUES = [
  {
    icon: Globe2,
    title: "Open to everywhere",
    description:
      "From city hotels to countryside holiday homes, we want travelers to find a place to stay anywhere in the world, without the process feeling foreign.",
  },
  {
    icon: ShieldCheck,
    title: "Trust by design",
    description:
      "Every property on VOVACATION is reviewed by our team before it goes live, and partner verification documents are only ever seen by the reviewers who need them.",
  },
  {
    icon: Heart,
    title: "Built for the traveler",
    description:
      "Honest pricing, clear cancellation terms shown before you book, and support in the language and currency you're comfortable with.",
  },
];

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
      <h1 className="font-display text-3xl font-bold sm:text-4xl">About VOVACATION</h1>
      <p className="mt-4 max-w-2xl text-muted-foreground">
        VOVACATION is a global accommodation marketplace — a place to discover, compare, and book
        hotels, resorts, apartments, villas, guest houses, and holiday homes, wherever your journey
        takes you.
      </p>

      <div className="mt-12 grid gap-8 sm:grid-cols-3">
        {VALUES.map((value) => (
          <div key={value.title}>
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-50 text-primary">
              <value.icon className="h-5 w-5" />
            </div>
            <h2 className="mt-3 font-display text-base font-bold">{value.title}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{value.description}</p>
          </div>
        ))}
      </div>

      <div className="mt-16 border-t border-border pt-8 text-sm text-muted-foreground">
        <p>
          Have a question about VOVACATION? Reach us any time at{" "}
          <a href="mailto:hello@vovacation.com" className="text-primary underline underline-offset-2">
            hello@vovacation.com
          </a>
          .
        </p>
      </div>
    </div>
  );
}
