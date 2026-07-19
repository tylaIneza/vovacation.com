import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy Policy" };

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16 prose prose-slate">
      <h1 className="font-display text-2xl font-bold">Privacy Policy</h1>
      <p className="mt-4 text-sm text-muted-foreground">
        VOVACATION collects the account, booking, and property information needed to operate the
        platform — your name, contact details, and booking history, or, for partners, your
        business and property details. We don&apos;t sell your data. Private verification
        documents submitted by partners are only visible to Super Admins reviewing the
        submission.
      </p>
    </div>
  );
}
