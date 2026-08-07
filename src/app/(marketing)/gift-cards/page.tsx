import type { Metadata } from "next";
import { auth } from "@/lib/auth";
import { GiftCardPurchaseForm } from "@/features/gift-cards/components/gift-card-purchase-form";
import { canonicalAlternates } from "@/lib/seo/metadata";

export const metadata: Metadata = {
  title: "Gift cards",
  description: "Give the gift of travel — VOVACATION gift cards, redeemable on any stay or experience, no expiration.",
  alternates: canonicalAlternates("/gift-cards"),
};

export default async function GiftCardsPage() {
  const session = await auth();

  return (
    <div className="mx-auto max-w-lg px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="font-display text-2xl font-bold sm:text-3xl">Gift cards</h1>
      <p className="mt-2 text-muted-foreground">
        Give the gift of travel. Redeemable on any stay or experience — no expiration.
      </p>

      <div className="mt-8">
        <GiftCardPurchaseForm isSignedIn={Boolean(session?.user)} />
      </div>
    </div>
  );
}
