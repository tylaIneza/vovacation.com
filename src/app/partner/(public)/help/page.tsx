import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Partner help" };

const SECTIONS = [
  {
    heading: "Getting your property listed",
    body: "Register as a partner, add your property details, rooms, and pricing, then submit for review. Our team checks every submission before it goes live — you'll be notified if it's approved, or if changes are needed.",
  },
  {
    heading: "Verification documents",
    body: "Any verification documents you upload are only visible to the Super Admins reviewing your submission, never published publicly.",
  },
  {
    heading: "Cancellation and payment policies",
    body: "Set your own cancellation and payment policy text from your property's settings — this is shown to guests before they book, so make sure it's accurate and up to date.",
  },
  {
    heading: "Managing bookings and availability",
    body: "Your partner dashboard shows incoming bookings and lets you manage room availability so guests always see accurate dates.",
  },
  {
    heading: "Payouts",
    body: "Guest payments are processed through Stripe. If you have a question about a specific payout, contact our partner support team with your booking reference.",
  },
];

export default function PartnerHelpPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6 lg:px-8">
      <h1 className="font-display text-3xl font-bold sm:text-4xl">Partner help</h1>
      <p className="mt-4 text-muted-foreground">
        Answers for property partners — from getting listed to managing bookings.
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
        Still need help?{" "}
        <a href="mailto:partners@vovacation.com" className="text-primary underline underline-offset-2">
          partners@vovacation.com
        </a>{" "}
        or visit our{" "}
        <Link href="/help" className="text-primary underline underline-offset-2">
          general Help center
        </Link>
        .
      </p>
    </div>
  );
}
