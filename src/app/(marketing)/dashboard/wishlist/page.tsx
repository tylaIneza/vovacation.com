import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Heart } from "lucide-react";
import { auth } from "@/lib/auth";
import { getUserWishlist } from "@/services/wishlist.service";
import { WishlistCard } from "@/components/dashboard/wishlist-card";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata: Metadata = { title: "Wishlist", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function WishlistPage() {
  const session = await auth();
  if (!session?.user) redirect("/login?callbackUrl=/dashboard/wishlist");

  const properties = await getUserWishlist(session.user.id);

  if (properties.length === 0) {
    return (
      <EmptyState
        icon={Heart}
        title="No saved properties yet"
        description="Tap the heart on any stay to save it here."
        action={{ label: "Browse stays", href: "/search" }}
      />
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
