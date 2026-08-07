"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Star } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConvertedPrice } from "@/components/layout/converted-price";
import { reviewScoreLabel } from "@/utils/reviews";
import { blurDataURL } from "@/lib/image-placeholder";
import type { SearchResultProperty } from "@/services/search.service";

const TYPE_LABEL: Record<string, string> = {
  HOTEL: "Hotel",
  RESORT: "Resort",
  APARTMENT: "Apartment",
  VILLA: "Villa",
  GUEST_HOUSE: "Guest house",
  HOLIDAY_HOME: "Holiday home",
};

export function PropertyResultCard(props: SearchResultProperty & { priority?: boolean }) {
  const { priority, ...property } = props;
  const [imageIndex, setImageIndex] = useState(0);
  const images = property.images.length > 0 ? property.images : [null];

  return (
    <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4 transition-all duration-200 hover:border-primary-200 hover:shadow-md sm:flex-row">
      <div className="relative h-56 w-full shrink-0 overflow-hidden rounded-lg bg-muted sm:h-auto sm:w-64">
        {images[imageIndex] ? (
          <Image
            src={images[imageIndex]!}
            alt={property.name}
            fill
            sizes="256px"
            className="object-cover"
            priority={priority}
            loading={priority ? undefined : "lazy"}
            placeholder="blur"
            blurDataURL={blurDataURL()}
          />
        ) : (
          <div className="h-full w-full bg-gradient-to-br from-green-200 to-gold-200" />
        )}
        <Badge className="absolute left-2 top-2 bg-white/90 text-foreground hover:bg-white/90">
          {TYPE_LABEL[property.type] ?? property.type}
        </Badge>
        {images.length > 1 ? (
          <>
            <button
              type="button"
              aria-label="Previous photo"
              onClick={() => setImageIndex((i) => (i - 1 + images.length) % images.length)}
              className="absolute left-1 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-white hover:bg-black/60"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="Next photo"
              onClick={() => setImageIndex((i) => (i + 1) % images.length)}
              className="absolute right-1 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-white hover:bg-black/60"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col">
        <div className="flex items-start justify-between gap-2">
          <div>
            <Link href={`/hotel/${property.slug}`} className="font-display text-lg font-semibold hover:underline">
              {property.name}
            </Link>
            <p className="text-sm text-muted-foreground">
              {property.cityName}, {property.countryName}
            </p>
          </div>
          {property.starRating ? (
            <span className="flex shrink-0 items-center gap-0.5 text-sm text-muted-foreground">
              <Star className="h-3.5 w-3.5 fill-gold text-gold" />
              {property.starRating}
            </span>
          ) : null}
        </div>

        {property.rating.count > 0 ? (
          <div className="mt-2 flex items-center gap-2">
            <span className="rounded-md bg-primary-600 px-1.5 py-0.5 text-xs font-semibold text-white">
              {property.rating.average.toFixed(1)}
            </span>
            <span className="text-sm font-medium">{reviewScoreLabel(property.rating.average)}</span>
            <span className="text-sm text-muted-foreground">
              ({property.rating.count} review{property.rating.count === 1 ? "" : "s"})
            </span>
          </div>
        ) : null}

        {property.amenities.length > 0 ? (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {property.amenities.slice(0, 4).map((amenity) => (
              <span
                key={amenity}
                className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground"
              >
                {amenity}
              </span>
            ))}
          </div>
        ) : null}

        {property.freeCancellation ? (
          <p className="mt-2 text-sm font-medium text-green-600">Free cancellation</p>
        ) : null}

        <div className="mt-auto flex items-end justify-between gap-4 pt-4">
          <div>
            {property.availableRooms > 0 ? (
              <p className="text-xs text-muted-foreground">
                {property.availableRooms} room type{property.availableRooms === 1 ? "" : "s"} available
              </p>
            ) : (
              <p className="text-xs text-destructive">No rooms available for these dates</p>
            )}
            {property.pricePerNight ? (
              <p className="text-lg font-semibold text-foreground">
                <ConvertedPrice amount={property.pricePerNight.amount} currency={property.pricePerNight.currency} />
                <span className="text-sm font-normal text-muted-foreground"> / night</span>
              </p>
            ) : null}
            {property.totalStayPrice ? (
              <p className="text-sm text-muted-foreground">
                <ConvertedPrice amount={property.totalStayPrice.amount} currency={property.totalStayPrice.currency} />
                {property.nights ? ` total for ${property.nights} night${property.nights === 1 ? "" : "s"}` : ""}
              </p>
            ) : null}
          </div>
          <Button asChild>
            <Link href={`/hotel/${property.slug}`}>Reserve</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
