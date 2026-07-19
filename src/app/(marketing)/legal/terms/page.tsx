import type { Metadata } from "next";

export const metadata: Metadata = { title: "Terms of Service" };

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16 prose prose-slate">
      <h1 className="font-display text-2xl font-bold">Terms of Service</h1>
      <p className="mt-4 text-sm text-muted-foreground">
        By creating a VOVACATION account, you agree to use the platform lawfully, provide
        accurate booking and property information, and honor the cancellation and payment
        policies shown at the time of booking or listing. Property partners are responsible for
        the accuracy of the listings, pricing, and availability they submit for review.
      </p>
    </div>
  );
}
