import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck, CalendarX, Mail, ArrowRight } from "lucide-react";
import { buildFAQSchema } from "@/lib/seo/json-ld";
import { JsonLd } from "@/lib/seo/json-ld-script";
import { canonicalAlternates } from "@/lib/seo/metadata";

export const metadata: Metadata = { title: "Help center", alternates: canonicalAlternates("/help") };

const TOPICS = [
  {
    icon: ShieldCheck,
    title: "Safety information",
    description: "How we review properties, and tips for staying safe while you travel.",
    href: "/help/safety",
  },
  {
    icon: CalendarX,
    title: "Cancellation options",
    description: "How cancellations and refunds work for a booking.",
    href: "/help/cancellation",
  },
  {
    icon: Mail,
    title: "Contact us",
    description: "Reach our support, partner, or general teams directly.",
    href: "/contact",
  },
];

const FAQS = [
  {
    question: "How do I book a stay?",
    answer:
      "Search for a destination and dates on the homepage, choose a property and room, and complete checkout — you'll get a confirmation once payment succeeds.",
  },
  {
    question: "How do I change or cancel a booking?",
    answer:
      "Go to your dashboard's Bookings page. Cancellation terms are set by each property and shown before you book; see Cancellation options above for details.",
  },
  {
    question: "Is my payment information secure?",
    answer:
      "Payments are processed by Stripe, a PCI-compliant payment provider. VOVACATION never stores your full card number.",
  },
  {
    question: "How do I list my property?",
    answer:
      "Register as a partner and submit your property for review from your partner dashboard. Our team reviews every submission before it goes live.",
  },
];

export default function HelpCenterPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
      <JsonLd data={buildFAQSchema(FAQS)} />
      <h1 className="font-display text-3xl font-bold sm:text-4xl">Help center</h1>
      <p className="mt-4 max-w-2xl text-muted-foreground">
        Find answers about bookings, safety, and cancellations — or reach out to our team
        directly.
      </p>

      <div className="mt-10 grid gap-4 sm:grid-cols-3">
        {TOPICS.map((topic) => (
          <Link
            key={topic.href}
            href={topic.href}
            className="group flex flex-col rounded-xl border border-border p-5 transition-colors hover:border-primary-300"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-50 text-primary">
              <topic.icon className="h-5 w-5" />
            </div>
            <h2 className="mt-3 font-display text-base font-bold">{topic.title}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{topic.description}</p>
            <span className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary">
              Learn more
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </span>
          </Link>
        ))}
      </div>

      <div className="mt-16">
        <h2 className="font-display text-xl font-bold">Frequently asked questions</h2>
        <div className="mt-6 divide-y divide-border border-t border-border">
          {FAQS.map((faq) => (
            <div key={faq.question} className="py-5">
              <h3 className="font-display text-sm font-bold">{faq.question}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{faq.answer}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
