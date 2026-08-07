import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Gift, Users } from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getReferralStats, REFERRAL_REWARD_AMOUNT } from "@/services/referral.service";
import { formatCurrency } from "@/utils/currency";
import { EmptyState } from "@/components/ui/empty-state";
import { ReferralLinkCard } from "@/components/dashboard/referral-link-card";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = { title: "Refer a friend", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function ReferralsPage() {
  const session = await auth();
  if (!session?.user) redirect("/login?callbackUrl=/dashboard/referrals");

  const [user, stats] = await Promise.all([
    prisma.user.findUnique({ where: { id: session.user.id }, select: { referralCode: true } }),
    getReferralStats(session.user.id),
  ]);
  if (!user) redirect("/login?callbackUrl=/dashboard/referrals");

  const referralUrl = `${siteConfig.url}/register?ref=${user.referralCode}`;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">Refer a friend</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Give friends {formatCurrency(REFERRAL_REWARD_AMOUNT, "USD")}, get {formatCurrency(REFERRAL_REWARD_AMOUNT, "USD")} — both of you get a gift card
          once they complete their first stay.
        </p>
      </div>

      <ReferralLinkCard referralCode={user.referralCode} referralUrl={referralUrl} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-border p-5">
          <p className="text-sm font-medium text-muted-foreground">Friends referred</p>
          <p className="mt-1 font-display text-2xl font-bold">{stats.referredCount}</p>
        </div>
        <div className="rounded-xl border border-border p-5">
          <p className="text-sm font-medium text-muted-foreground">Total earned</p>
          <p className="mt-1 font-display text-2xl font-bold">{formatCurrency(stats.totalEarned, "USD")}</p>
        </div>
      </div>

      <div>
        <h2 className="font-display text-lg font-semibold">Reward history</h2>
        {stats.rewards.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No rewards yet"
            description="Share your link — you'll see rewards here once a referred friend completes their first stay."
            className="mt-4"
          />
        ) : (
          <div className="mt-4 space-y-3">
            {stats.rewards.map((reward) => (
              <div key={reward.id} className="flex items-center justify-between rounded-xl border border-border p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-50 text-primary">
                    <Gift className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-medium">
                      {reward.referee.firstName} {reward.referee.lastName.charAt(0)}.
                    </p>
                    <p className="text-xs text-muted-foreground">{reward.grantedAt.toLocaleDateString()}</p>
                  </div>
                </div>
                <p className="text-sm font-semibold text-green-600">
                  +{formatCurrency(reward.rewardAmount.toNumber(), reward.currency)}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
