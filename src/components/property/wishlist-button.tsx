"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Heart } from "lucide-react";
import { toast } from "sonner";
import { toggleWishlist } from "@/actions/wishlist.actions";
import { cn } from "@/lib/utils";

interface WishlistButtonProps {
  propertyId: string;
  initialWishlisted: boolean;
  isAuthenticated: boolean;
  className?: string;
}

export function WishlistButton({
  propertyId,
  initialWishlisted,
  isAuthenticated,
  className,
}: WishlistButtonProps) {
  const router = useRouter();
  const [wishlisted, setWishlisted] = useState(initialWishlisted);
  const [isPending, startTransition] = useTransition();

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
