import Image from "next/image";
import Link from "next/link";
import { Star } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConvertedPrice } from "@/components/layout/converted-price";
import { reviewScoreLabel } from "@/utils/reviews";
import { blurDataURL } from "@/lib/image-placeholder";

const TYPE_LABEL: Record<string, string> = {
  HOTEL: "Hotel",
  RESORT: "Resort",
  APARTMENT: "Apartment",
  VILLA: "Villa",
  GUEST_HOUSE: "Guest house",
  HOLIDAY_HOME: "Holiday home",
};

interface PropertyCardProps {
  slug: string;
  name: string;
  type: string;
  starRating: number | null;
  coverImage: string | null;
  cityName: string;
  countryName: string;
  fromPrice: { amount: number; currency: string } | null;
  rating: { average: number; count: number };
  /** Set on the first card of an above-the-fold grid (e.g. FeaturedStays) so next/image preloads it as the LCP candidate instead of lazy-loading it like every other card. */
  priority?: boolean;
}

export function PropertyCard({
  slug,
  name,
  type,
  starRating,
  coverImage,
  cityName,
  countryName,
  fromPrice,
  rating,
  priority,
}: PropertyCardProps) {
  return (
    <div className="group flex h-full flex-col">
      <Link
        href={`/hotel/${slug}`}
        className="block rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <div className="relative h-52 overflow-hidden rounded-xl bg-muted shadow-sm transition-shadow duration-300 group-hover:shadow-lg">
          {coverImage ? (
            <Image
              src={coverImage}
              alt={name}
              fill
              sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
              className="object-cover transition-transform duration-500 group-hover:scale-105"
              priority={priority}
              loading={priority ? undefined : "lazy"}
              placeholder="blur"
              blurDataURL={blurDataURL()}
            />
          ) : (
            <div className="h-full w-full bg-gradient-to-br from-green-200 to-gold-200" />
          )}
          <Badge className="absolute left-3 top-3 bg-white/90 text-foreground hover:bg-white/90">
            {TYPE_LABEL[type] ?? type}
          </Badge>
        </div>

        <div className="mt-3 space-y-1">
          <div className="flex items-start justify-between gap-2">
            <p className="font-medium leading-snug">{name}</p>
            {starRating ? (
              <span className="flex shrink-0 items-center gap-0.5 text-sm text-muted-foreground">
                <Star className="h-3.5 w-3.5 fill-gold text-gold" />
                {starRating}
              </span>
            ) : null}
          </div>
          <p className="text-sm text-muted-foreground">
            {cityName}, {countryName}
          </p>

          {rating.count > 0 ? (
            <div className="flex items-center gap-2 pt-0.5">
              <span className="rounded-md bg-primary-600 px-1.5 py-0.5 text-xs font-semibold text-white">
                {rating.average.toFixed(1)}
              </span>
              <span className="text-sm font-medium">{reviewScoreLabel(rating.average)}</span>
              <span className="text-sm text-muted-foreground">
                ({rating.count} review{rating.count === 1 ? "" : "s"})
              </span>
            </div>
          ) : null}

          {fromPrice ? (
            <p className="pt-1 text-sm">
              <ConvertedPrice
                amount={fromPrice.amount}
                currency={fromPrice.currency}
                className="font-semibold text-foreground"
              />{" "}
              <span className="text-muted-foreground">/ night</span>
            </p>
          ) : null}
        </div>
      </Link>

      <Button asChild size="sm" className="mt-3 w-full">
        <Link href={`/hotel/${slug}`}>Book now</Link>
      </Button>
    </div>
  );
}
