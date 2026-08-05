import type { Metadata } from "next";
import { canonicalAlternates } from "@/lib/seo/metadata";

export const metadata: Metadata = { title: "Press", alternates: canonicalAlternates("/press") };

export default function PressPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6 lg:px-8">
      <h1 className="font-display text-3xl font-bold sm:text-4xl">Press</h1>
      <p className="mt-4 text-muted-foreground">
        Journalists and media partners can reach our team directly for interviews, comment, or
        background on VOVACATION.
      </p>
      <p className="mt-4 text-muted-foreground">
        Email{" "}
        <a href="mailto:press@vovacation.com" className="text-primary underline underline-offset-2">
          press@vovacation.com
        </a>{" "}
        and we&apos;ll get back to you as quickly as we can. Please avoid using our name or logo to
        imply an endorsement or partnership without first checking in with us.
      </p>
    </div>
  );
}
