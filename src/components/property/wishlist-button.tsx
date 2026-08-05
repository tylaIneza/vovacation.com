"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Heart } from "lucide-react";
import { toast } from "sonner";
import { toggleWishlist, getWishlistStatus } from "@/actions/wishlist.actions";
import { cn } from "@/lib/utils";

interface WishlistButtonProps {
  propertyId: string;
  className?: string;
  /**
   * Skips the self-fetch below when the caller already knows the answer —
   * e.g. the wishlist dashboard rendering N already-wishlisted cards would
   * otherwise fire N redundant requests on mount for a fact it already
   * knows. Omit this on pages (like the hotel detail page) that don't have
   * that context server-side and want ISR eligibility instead.
   */
  initialWishlisted?: boolean;
}

/**
 * Fetches its own wishlisted state client-side (via useSession, which reads
 * an already-fetched session, plus a small server action for the
 * wishlisted boolean — skipped entirely for signed-out visitors, and for
 * any caller that already knows via `initialWishlisted`) instead of the
 * page computing it server-side per request. That's what lets the hotel
 * page itself have no session dependency and be ISR-eligible — see the
 * `revalidate` export on hotel/[slug]/page.tsx.
 */
export function WishlistButton({ propertyId, className, initialWishlisted }: WishlistButtonProps) {
  const router = useRouter();
  const { status: sessionStatus } = useSession();
  const isAuthenticated = sessionStatus === "authenticated";
  const [wishlisted, setWishlisted] = useState(initialWishlisted ?? false);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (initialWishlisted !== undefined) return;
    // getWishlistStatus already resolves to wishlisted: false when there's
    // no session, so there's no need to special-case isAuthenticated here —
    // that would mean calling setState synchronously in the effect body.
    let cancelled = false;
    getWishlistStatus(propertyId).then((result) => {
      if (!cancelled) setWishlisted(result.wishlisted);
    });
    return () => {
      cancelled = true;
    };
  }, [propertyId, isAuthenticated, initialWishlisted]);

  function handleClick() {
    if (!isAuthenticated) {
      router.push("/login?callbackUrl=/dashboard/wishlist");
      return;
    }

    setWishlisted((prev) => !prev);
    startTransition(async () => {
      const result = await toggleWishlist(propertyId);
      if (!result.success) {
        setWishlisted((prev) => !prev);
        toast.error(result.error);
        return;
      }
      setWishlisted(result.wishlisted);
    });
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={isPending}
      aria-label={wishlisted ? "Remove from wishlist" : "Save to wishlist"}
      aria-pressed={wishlisted}
      className={cn(
        "flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-foreground shadow transition-colors hover:bg-white",
        className,
      )}
    >
      <Heart className={cn("h-4 w-4", wishlisted && "fill-destructive text-destructive")} />
    </button>
  );
}
