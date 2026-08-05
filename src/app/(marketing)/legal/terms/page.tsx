import type { Metadata } from "next";
import { canonicalAlternates } from "@/lib/seo/metadata";

export const metadata: Metadata = { title: "Terms of Service", alternates: canonicalAlternates("/legal/terms") };

const SECTIONS: { heading: string; body: React.ReactNode }[] = [
  {
    heading: "1. Acceptance of these terms",
    body: (
      <p>
        By creating a VOVACATION account or using our platform, you agree to these Terms of
        Service. If you are entering into this agreement on behalf of a business (for example, as
        a property partner), you confirm you have authority to bind that business.
      </p>
    ),
  },
  {
    heading: "2. What VOVACATION is",
    body: (
      <p>
        VOVACATION is a marketplace that connects guests with independent accommodation
        providers — hotels, resorts, apartments, villas, guest houses, and holiday homes. We are
        not the owner or operator of the properties listed on our platform; each property remains
        responsible for the accommodation it provides.
      </p>
    ),
  },
  {
    heading: "3. Accounts",
    body: (
      <p>
        You must provide accurate information when creating an account and keep your credentials
        confidential. You are responsible for activity that occurs under your account. You must be
        old enough to form a binding contract under the law of your country of residence.
      </p>
    ),
  },
  {
    heading: "4. Listings and property partners",
    body: (
      <p>
        Every property submitted by a partner is reviewed by our team before it becomes visible to
        guests, and may be suspended if it no longer meets our standards. Partners are solely
        responsible for the accuracy of their listing content, pricing, availability, and for
        complying with the tourism, hospitality, health and safety, and tax laws of the
        jurisdiction where the property is located.
      </p>
    ),
  },
  {
    heading: "5. Bookings, payments, and currency",
    body: (
      <p>
        When you book, you agree to pay the price shown at checkout. Payments are processed
        through our third-party payment provider (Stripe); VOVACATION does not store your full
        card details. Prices may be displayed in a currency of your choice for convenience, but the
        amount actually charged is determined at checkout and may differ slightly due to exchange
        rate timing.
      </p>
    ),
  },
  {
    heading: "6. Cancellations and refunds",
    body: (
      <p>
        Cancellation terms are set by each property and shown before you complete a booking. You
        can request a cancellation from your dashboard, and any refund is handled according to
        that property&apos;s stated policy. In the EU/UK and other jurisdictions with an equivalent
        rule, statutory rights to cancel a distance contract typically do not apply to
        accommodation services booked for a specific date, consistent with Article 16(l) of EU
        Directive 2011/83/EU on consumer rights — this section does not limit any other mandatory
        consumer protection you have under local law.
      </p>
    ),
  },
  {
    heading: "7. Acceptable use",
    body: (
      <p>
        You agree not to misuse the platform — including submitting false listings or reviews,
        attempting to circumvent our booking or payment flow, or accessing another user&apos;s
        account or data without authorization.
      </p>
    ),
  },
  {
    heading: "8. Intellectual property",
    body: (
      <p>
        The VOVACATION name, logo, and platform design are our property. Content you or a partner
        submits (listing photos, descriptions, reviews) remains owned by its submitter, who grants
        us a license to display it on the platform for the purpose of operating the marketplace.
      </p>
    ),
  },
  {
    heading: "9. Disclaimers and liability",
    body: (
      <p>
        VOVACATION facilitates bookings but does not guarantee the accuracy of listings created by
        partners or the quality of any stay. To the fullest extent permitted by applicable law, our
        liability is limited to the amount you paid for the relevant booking, except where
        liability cannot be limited under mandatory law (for example, for fraud or for rights that
        cannot be waived under consumer protection law in your country).
      </p>
    ),
  },
  {
    heading: "10. Governing law and disputes",
    body: (
      <p>
        Except where mandatory consumer protection law in your country of residence provides
        otherwise, these Terms are governed by the laws of the jurisdiction in which VOVACATION is
        established, and disputes will be subject to the courts of that jurisdiction. Nothing here
        removes any statutory right you have to bring a claim in your own country&apos;s courts.
      </p>
    ),
  },
  {
    heading: "11. Changes to these terms",
    body: (
      <p>
        We may update these Terms as our services or applicable law evolve. Continued use of
        VOVACATION after an update constitutes acceptance of the revised Terms.
      </p>
    ),
  },
];

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
      <h1 className="font-display text-3xl font-bold sm:text-4xl">Terms of Service</h1>
      <p className="mt-3 text-sm text-muted-foreground">Last updated: July 22, 2026</p>

      <div className="mt-8 space-y-8">
        {SECTIONS.map((section) => (
          <section key={section.heading}>
            <h2 className="font-display text-lg font-bold text-foreground">{section.heading}</h2>
            <div className="mt-2 text-sm text-muted-foreground">{section.body}</div>
          </section>
        ))}
      </div>
    </div>
  );
}
