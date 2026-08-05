import type { Metadata } from "next";
import { canonicalAlternates } from "@/lib/seo/metadata";

export const metadata: Metadata = { title: "Safety information", alternates: canonicalAlternates("/help/safety") };

const SECTIONS = [
  {
    heading: "Every listed property is reviewed",
    body: "Properties submitted by partners don't go live automatically — our team reviews each one, and can request changes, reject a submission, or suspend a property later if it no longer meets our standards.",
  },
  {
    heading: "Verification stays private",
    body: "When a partner submits verification documents, they're only ever visible to the authorized reviewers assessing that submission — never published or shared publicly.",
  },
  {
    heading: "Protecting your account",
    body: "Use a strong, unique password, and never share your login details. If you notice unfamiliar activity on your account, contact support immediately.",
  },
  {
    heading: "While you travel",
    body: "Confirm check-in details directly with the property ahead of arrival, keep a copy of your booking confirmation, and use official VOVACATION channels for any payment — never send money outside the platform.",
  },
  {
    heading: "Report a concern",
    body: "If something about a listing, a booking, or another user doesn't seem right, tell us. We investigate every report.",
  },
];

export default function SafetyPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6 lg:px-8">
      <h1 className="font-display text-3xl font-bold sm:text-4xl">Safety information</h1>
      <p className="mt-4 text-muted-foreground">
        A few ways we work to keep VOVACATION trustworthy, and how you can stay safe while
        traveling.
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
        Need to report something?{" "}
        <a href="mailto:safety@vovacation.com" className="text-primary underline underline-offset-2">
          safety@vovacation.com
        </a>
      </p>
    </div>
  );
}
