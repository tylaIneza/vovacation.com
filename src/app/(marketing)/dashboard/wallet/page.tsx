import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Coins, Gift } from "lucide-react";
import { auth } from "@/lib/auth";
import { getLoyaltyHistory, LOYALTY_MIN_REDEEMABLE_POINTS, pointsToDollars } from "@/services/loyalty.service";
import { getUserGiftCards } from "@/services/gift-card.service";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { formatCurrency } from "@/utils/currency";

export const metadata: Metadata = { title: "Wallet", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function WalletPage() {
  const session = await auth();
  if (!session?.user) redirect("/login?callbackUrl=/dashboard/wallet");

  const userId = session.user.id;
  const userEmail = session.user.email;

  const [loyalty, giftCards] = await Promise.all([getLoyaltyHistory(userId), getUserGiftCards(userId)]);

  const allGiftCards = [...giftCards.received, ...giftCards.purchased.filter((c) => c.recipientEmail === userEmail)];
  const activeGiftCards = allGiftCards.filter((c) => c.status === "ACTIVE" && c.balance.toNumber() > 0);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-bold">Wallet</h1>
        <p className="mt-1 text-sm text-muted-foreground">Your loyalty points and gift card balances.</p>
      </div>

      <section className="rounded-xl border border-border p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gold-100 text-gold-700">
              <Coins className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Loyalty points</p>
              <p className="font-display text-2xl font-bold">{loyalty.balance.toLocaleString()}</p>
            </div>
          </div>
          <p className="text-sm text-muted-foreground">
            Worth {formatCurrency(pointsToDollars(loyalty.balance), "USD")}
            {loyalty.balance < LOYALTY_MIN_REDEEMABLE_POINTS ? (
              <span className="block text-xs">Earn {LOYALTY_MIN_REDEEMABLE_POINTS - loyalty.balance} more to redeem</span>
            ) : null}
          </p>
        </div>

        {loyalty.transactions.length > 0 ? (
          <div className="mt-5 space-y-2 border-t border-border pt-4">
            {loyalty.transactions.slice(0, 8).map((tx) => (
              <div key={tx.id} className="flex items-center justify-between text-sm">
                <div>
                  <p>{tx.reason}</p>
                  <p className="text-xs text-muted-foreground">{tx.createdAt.toLocaleDateString()}</p>
                </div>
                <span className={tx.points > 0 ? "font-medium text-green-600" : "font-medium text-muted-foreground"}>
                  {tx.points > 0 ? "+" : ""}
                  {tx.points}
                </span>
              </div>
            ))}
          </div>
        ) : null}
      </section>

      <section>
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold">Gift cards</h2>
          <Button asChild size="sm" variant="outline">
            <Link href="/gift-cards">Buy a gift card</Link>
          </Button>
        </div>

        {activeGiftCards.length === 0 ? (
          <EmptyState
            icon={Gift}
            title="No active gift cards"
            description="Gift cards you buy, receive, or earn from referrals will show up here."
            className="mt-4"
          />
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {activeGiftCards.map((card) => (
              <div key={card.id} className="rounded-xl border border-border bg-gradient-to-br from-primary-600 to-primary-800 p-5 text-white">
                <div className="flex items-center justify-between">
                  <Gift className="h-5 w-5 opacity-80" />
                  <Badge className="bg-white/20 text-white hover:bg-white/20">Active</Badge>
                </div>
                <p className="mt-3 font-display text-2xl font-bold">{formatCurrency(card.balance.toNumber(), card.currency)}</p>
                <p className="mt-1 font-mono text-sm text-white/80">{card.code}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
