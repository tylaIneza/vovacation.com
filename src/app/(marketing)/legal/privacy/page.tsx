import type { Metadata } from "next";
import { canonicalAlternates } from "@/lib/seo/metadata";

export const metadata: Metadata = { title: "Privacy Policy", alternates: canonicalAlternates("/legal/privacy") };

const SECTIONS: { heading: string; body: React.ReactNode }[] = [
  {
    heading: "1. Who this policy covers",
    body: (
      <p>
        This Privacy Policy explains how VOVACATION collects, uses, and protects personal data
        when you use our website and services as a guest, a property partner, or a visitor. It
        applies regardless of where in the world you access VOVACATION from, and is written with
        the EU/UK General Data Protection Regulation (GDPR) as a baseline, alongside other
        applicable data protection laws.
      </p>
    ),
  },
  {
    heading: "2. Data we collect",
    body: (
      <ul className="list-disc space-y-1 pl-5">
        <li><strong>Account data:</strong> name, email address, password (hashed), and role (guest or partner).</li>
        <li><strong>Booking data:</strong> stay dates, room selections, guest counts, and booking history.</li>
        <li><strong>Payment data:</strong> processed by our payment provider (Stripe) — VOVACATION does not store full card numbers.</li>
        <li><strong>Partner &amp; property data:</strong> business details, listing content, and verification documents submitted for review.</li>
        <li><strong>Preferences:</strong> your selected language and currency, stored in your browser&apos;s local storage.</li>
        <li><strong>Technical data:</strong> IP address, device/browser type, and session identifiers needed to keep you signed in and to secure the platform.</li>
      </ul>
    ),
  },
  {
    heading: "3. Why we process your data (legal bases)",
    body: (
      <ul className="list-disc space-y-1 pl-5">
        <li><strong>Performance of a contract:</strong> creating your account, processing bookings, and enabling partner listings.</li>
        <li><strong>Legitimate interests:</strong> fraud prevention, platform security, and improving our services.</li>
        <li><strong>Legal obligation:</strong> tax, accounting, and regulatory record-keeping.</li>
        <li><strong>Consent:</strong> optional marketing communications, which you may withdraw at any time.</li>
      </ul>
    ),
  },
  {
    heading: "4. Who we share data with",
    body: (
      <p>
        We share data only where necessary to operate the platform: with payment processors
        (Stripe) to complete bookings, with the property you book to fulfil your reservation, and
        with service providers who host our infrastructure under contractual confidentiality
        obligations. Partner verification documents are visible only to authorized Super Admins
        reviewing that submission. <strong>We do not sell your personal data.</strong>
      </p>
    ),
  },
  {
    heading: "5. International data transfers",
    body: (
      <p>
        Because VOVACATION serves guests and partners across many countries, your data may be
        processed in a country other than the one you live in. Where we transfer personal data
        out of the EEA/UK, we rely on appropriate safeguards such as Standard Contractual Clauses
        or an equivalent adequacy mechanism.
      </p>
    ),
  },
  {
    heading: "6. Data retention",
    body: (
      <p>
        We keep account and booking records for as long as your account is active and for a
        reasonable period afterward to meet accounting, tax, and dispute-resolution obligations.
        Partner verification documents are retained only as long as needed for review and
        compliance purposes, then deleted or anonymized.
      </p>
    ),
  },
  {
    heading: "7. Your rights",
    body: (
      <>
        <p>Depending on where you live, you may have the right to:</p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>Access the personal data we hold about you;</li>
          <li>Correct inaccurate or incomplete data;</li>
          <li>Request erasure of your data (&quot;right to be forgotten&quot;);</li>
          <li>Restrict or object to certain processing;</li>
          <li>Receive your data in a portable format;</li>
          <li>Withdraw consent at any time, without affecting past processing;</li>
          <li>Lodge a complaint with your local data protection supervisory authority.</li>
        </ul>
        <p className="mt-2">
          To exercise any of these rights, contact us at{" "}
          <a href="mailto:privacy@vovacation.com" className="text-primary underline underline-offset-2">
            privacy@vovacation.com
          </a>
          .
        </p>
      </>
    ),
  },
  {
    heading: "8. Cookies and local storage",
    body: (
      <p>
        We use an essential session cookie to keep you signed in, and store your language and
        currency preference in your browser&apos;s local storage rather than a tracking cookie. We
        do not use third-party advertising cookies.
      </p>
    ),
  },
  {
    heading: "9. Children",
    body: (
      <p>
        VOVACATION is not directed at children, and we do not knowingly collect personal data from
        anyone under the age of 16. Accounts must be created and managed by an adult.
      </p>
    ),
  },
  {
    heading: "10. Changes to this policy",
    body: (
      <p>
        We may update this policy as our services or applicable law evolve. Material changes will
        be reflected by updating the date below.
      </p>
    ),
  },
];

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
      <h1 className="font-display text-3xl font-bold sm:text-4xl">Privacy Policy</h1>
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
