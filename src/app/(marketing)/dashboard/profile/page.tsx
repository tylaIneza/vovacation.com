import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { AvatarUpload } from "@/features/profile/components/avatar-upload";
import { ProfileForm } from "@/features/profile/components/profile-form";
import { ChangePasswordForm } from "@/features/profile/components/change-password-form";
import { PrivacySettings } from "@/features/profile/components/privacy-settings";
import { getGuestBadges } from "@/services/review.service";
import { GUEST_BADGE_DEFINITIONS } from "@/lib/badges";

export const metadata: Metadata = { title: "Profile", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const session = await auth();
  if (!session?.user) redirect("/login?callbackUrl=/dashboard/profile");

  const [user, badges] = await Promise.all([
    prisma.user.findUnique({ where: { id: session.user.id } }),
    getGuestBadges(session.user.id),
  ]);
  if (!user) redirect("/login");

  const initials = `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase();

  return (
    <div className="space-y-8">
      <section>
        <h2 className="font-display text-lg font-semibold">Photo</h2>
        <div className="mt-4">
          <AvatarUpload initialUrl={user.avatar} initials={initials} />
        </div>
        {badges.length > 0 ? (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {badges.map((badgeId) => (
              <Badge key={badgeId} variant="outline" title={GUEST_BADGE_DEFINITIONS[badgeId].description}>
                {GUEST_BADGE_DEFINITIONS[badgeId].label}
              </Badge>
            ))}
          </div>
        ) : null}
      </section>

      <Separator />

      <section>
        <h2 className="font-display text-lg font-semibold">Personal information</h2>
        <div className="mt-4 max-w-md">
          <ProfileForm
            defaultValues={{
              firstName: user.firstName,
              lastName: user.lastName,
              phone: user.phone ?? "",
            }}
            email={user.email}
          />
        </div>
      </section>

      <Separator />

      <section>
        <h2 className="font-display text-lg font-semibold">Password</h2>
        <div className="mt-4 max-w-md">
          {user.passwordHash ? (
            <ChangePasswordForm />
          ) : (
            <p className="text-sm text-muted-foreground">
              You signed in with Google, so there&apos;s no password to manage here.
            </p>
          )}
        </div>
      </section>

      <Separator />

      <section>
        <h2 className="font-display text-lg font-semibold">Privacy</h2>
        <div className="mt-4 max-w-md">
          <PrivacySettings initialMarketingOptIn={user.marketingOptIn} />
        </div>
      </section>
    </div>
  );
}
