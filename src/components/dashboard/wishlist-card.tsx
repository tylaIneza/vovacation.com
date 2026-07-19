import { PropertyCard } from "@/components/home/property-card";
import { WishlistButton } from "@/components/property/wishlist-button";
import type { FeaturedProperty } from "@/services/property.service";

export function WishlistCard(property: FeaturedProperty) {
  return (
    <div className="relative">
      <WishlistButton
        propertyId={property.id}
        initialWishlisted
        isAuthenticated
        className="absolute right-3 top-3 z-10"
      />
      <PropertyCard {...property} />
    </div>
  );
}
