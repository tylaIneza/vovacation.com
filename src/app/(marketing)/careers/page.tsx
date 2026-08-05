import type { Metadata } from "next";
import { canonicalAlternates } from "@/lib/seo/metadata";

export const metadata: Metadata = { title: "Careers", alternates: canonicalAlternates("/careers") };

export default function CareersPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6 lg:px-8">
      <h1 className="font-display text-3xl font-bold sm:text-4xl">Careers at VOVACATION</h1>
      <p className="mt-4 text-muted-foreground">
        We&apos;re building a travel marketplace that works for guests and property partners
        everywhere, in whatever language and currency they think in. That takes people who care
        about the details of a good trip.
      </p>
      <p className="mt-4 text-muted-foreground">
        We don&apos;t have open roles listed right now, but we&apos;re always glad to hear from
        people who&apos;d like to work with us. Send a note and your CV to{" "}
        <a href="mailto:careers@vovacation.com" className="text-primary underline underline-offset-2">
          careers@vovacation.com
        </a>{" "}
        and we&apos;ll keep it on file for when a relevant role opens up.
      </p>
    </div>
  );
}
