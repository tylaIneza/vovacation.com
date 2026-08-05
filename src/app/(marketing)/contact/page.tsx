import type { Metadata } from "next";
import Link from "next/link";
import { Mail, LifeBuoy, Building2 } from "lucide-react";
import { canonicalAlternates } from "@/lib/seo/metadata";

export const metadata: Metadata = { title: "Contact us", alternates: canonicalAlternates("/contact") };

const CHANNELS = [
  {
    icon: LifeBuoy,
    title: "Guests",
    description: "Questions about a booking, a stay, or your account.",
    email: "support@vovacation.com",
  },
  {
    icon: Building2,
    title: "Property partners",
    description: "Help with listings, verification, or your partner dashboard.",
    email: "partners@vovacation.com",
  },
  {
    icon: Mail,
    title: "Everything else",
    description: "Press, careers, legal, or anything that doesn't fit above.",
    email: "hello@vovacation.com",
  },
];

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6 lg:px-8">
      <h1 className="font-display text-3xl font-bold sm:text-4xl">Contact us</h1>
      <p className="mt-4 text-muted-foreground">
        Pick the team that fits your question and email us directly — we aim to respond within 1–2
        business days.
      </p>

      <div className="mt-10 space-y-6">
        {CHANNELS.map((channel) => (
          <div key={channel.title} className="flex items-start gap-4 rounded-xl border border-border p-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-50 text-primary">
              <channel.icon className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold">{channel.title}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{channel.description}</p>
              <a
                href={`mailto:${channel.email}`}
                className="mt-1 inline-block text-sm text-primary underline underline-offset-2"
              >
                {channel.email}
              </a>
            </div>
          </div>
        ))}
      </div>

      <p className="mt-10 text-sm text-muted-foreground">
        Looking for answers to common questions first? Visit the{" "}
        <Link href="/help" className="text-primary underline underline-offset-2">
          Help center
        </Link>
        .
      </p>
    </div>
  );
}
