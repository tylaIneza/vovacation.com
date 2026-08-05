import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { getUserWishlist } from "@/services/wishlist.service";
import { WishlistCard } from "@/components/dashboard/wishlist-card";

export const metadata: Metadata = { title: "Wishlist", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function WishlistPage() {
  const session = await auth();
  if (!session?.user) redirect("/login?callbackUrl=/dashboard/wishlist");

  const properties = await getUserWishlist(session.user.id);

  if (properties.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border p-10 text-center text-muted-foreground">
        No saved properties yet — tap the heart on any stay to save it here.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {properties.map((property) => (
        <WishlistCard key={property.id} {...property} />
      ))}
    </div>
  );
}
