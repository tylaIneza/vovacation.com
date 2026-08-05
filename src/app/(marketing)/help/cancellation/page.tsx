import type { Metadata } from "next";
import Link from "next/link";
import { canonicalAlternates } from "@/lib/seo/metadata";

export const metadata: Metadata = {
  title: "Cancellation options",
  alternates: canonicalAlternates("/help/cancellation"),
};

const SECTIONS = [
  {
    heading: "Policies are set per property",
    body: "Each property sets its own cancellation and refund terms. You'll see them on the property page before you book, and again at checkout — review them before confirming your reservation.",
  },
  {
    heading: "How to cancel",
    body: "Go to Dashboard → Bookings, find the reservation, and choose Cancel booking. You'll get a confirmation once it's processed.",
  },
  {
    heading: "Refunds",
    body: "Refunds are issued according to the property's stated cancellation policy. Processing back to your original payment method can take several business days depending on your bank or card issuer.",
  },
  {
    heading: "Your statutory rights",
    body: "In the EU, UK, and jurisdictions with an equivalent rule, the standard right to cancel a distance contract within 14 days generally does not apply to accommodation booked for a specific date — this is a well-established exemption for travel and hospitality services. It doesn't limit any other consumer protection you're entitled to under the law of your country of residence.",
  },
];

export default function CancellationPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6 lg:px-8">
      <h1 className="font-display text-3xl font-bold sm:text-4xl">Cancellation options</h1>
      <p className="mt-4 text-muted-foreground">
        How cancelling a booking works, and what to expect for a refund.
      </p>

      <div className="mt-10 space-y-6">
        {SECTIONS.map((section) => (
          <section key={section.heading}>
            <h2 className="font-display text-base font-bold">{section.heading}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{section.body}</p>
          </section>
        ))}
      </div>

      <p className="mt-10 text-sm text-muted-foreground">
        Can&apos;t find your booking, or need help with a cancellation?{" "}
        <Link href="/contact" className="text-primary underline underline-offset-2">
          Contact us
        </Link>
        .
      </p>
    </div>
  );
}
