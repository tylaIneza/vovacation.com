"use client";

import { useCallback, useMemo, useState } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Checkbox } from "@/components/ui/checkbox";
import { Slider } from "@/components/ui/slider";
import { Separator } from "@/components/ui/separator";
import { PROPERTY_TYPES, ROOM_FEATURES } from "@/types/search";

interface SearchFiltersProps {
  amenities: { id: string; name: string }[];
  maxPrice?: number;
}

const STAR_OPTIONS = [5, 4, 3, 2];
const DEFAULT_MAX_PRICE = 1000;

export function SearchFilters({ amenities, maxPrice = DEFAULT_MAX_PRICE }: SearchFiltersProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const currentTypes = useMemo(() => searchParams.get("type")?.split(",").filter(Boolean) ?? [], [searchParams]);
  const currentAmenities = useMemo(
    () => searchParams.get("amenities")?.split(",").filter(Boolean) ?? [],
    [searchParams],
  );
  const currentRoomFeatures = useMemo(
    () => searchParams.get("roomFeatures")?.split(",").filter(Boolean) ?? [],
    [searchParams],
  );
  const currentRating = searchParams.get("rating");
  const currentFreeCancellation = searchParams.get("freeCancellation") === "1";
  const currentPayLater = searchParams.get("payLater") === "1";

  const [priceRange, setPriceRange] = useState<[number, number]>([
    Number(searchParams.get("minPrice")) || 0,
    Number(searchParams.get("maxPrice")) || maxPrice,
  ]);

  const updateParams = useCallback(
    (updates: Record<string, string | null>) => {
      const params = new URLSearchParams(searchParams.toString());
      params.set("page", "1");
      for (const [key, value] of Object.entries(updates)) {
        if (value === null || value === "") params.delete(key);
        else params.set(key, value);
      }
      router.push(`${pathname}?${params.toString()}`);
    },
    [pathname, router, searchParams],
  );

  function toggleListParam(param: string, value: string, current: string[]) {
    const next = current.includes(value)
      ? current.filter((v) => v !== value)
      : [...current, value];
    updateParams({ [param]: next.length > 0 ? next.join(",") : null });
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-medium">Price per night</h2>
        <Slider
          className="mt-4"
          min={0}
          max={maxPrice}
          step={10}
          value={priceRange}
          onValueChange={(value) => setPriceRange(value as [number, number])}
          onValueCommit={(value) =>
            updateParams({ minPrice: String(value[0]), maxPrice: String(value[1]) })
          }
        />
        <div className="mt-2 flex justify-between text-sm text-muted-foreground">
          <span>${priceRange[0]}</span>
          <span>${priceRange[1]}</span>
        </div>
      </div>

      <Separator />

      <div>
        <h2 className="font-medium">Star rating</h2>
        <div className="mt-3 space-y-2">
          {STAR_OPTIONS.map((stars) => (
            <label key={stars} className="flex cursor-pointer items-center gap-2 rounded-md px-1.5 py-1 -mx-1.5 text-sm transition-colors hover:bg-muted">
              <Checkbox
                checked={currentRating === String(stars)}
                onCheckedChange={() =>
                  updateParams({ rating: currentRating === String(stars) ? null : String(stars) })
                }
              />
              {stars}+ stars
            </label>
          ))}
        </div>
      </div>

      <Separator />

      <div>
        <h2 className="font-medium">Property type</h2>
        <div className="mt-3 space-y-2">
          {PROPERTY_TYPES.map((type) => (
            <label key={type.value} className="flex cursor-pointer items-center gap-2 rounded-md px-1.5 py-1 -mx-1.5 text-sm transition-colors hover:bg-muted">
              <Checkbox
                checked={currentTypes.includes(type.value)}
                onCheckedChange={() => toggleListParam("type", type.value, currentTypes)}
              />
              {type.label}
            </label>
          ))}
        </div>
      </div>

      <Separator />

      <div>
        <h2 className="font-medium">Amenities</h2>
        <div className="mt-3 space-y-2">
          {amenities.map((amenity) => (
            <label key={amenity.id} className="flex cursor-pointer items-center gap-2 rounded-md px-1.5 py-1 -mx-1.5 text-sm transition-colors hover:bg-muted">
              <Checkbox
                checked={currentAmenities.includes(amenity.name)}
                onCheckedChange={() => toggleListParam("amenities", amenity.name, currentAmenities)}
              />
              {amenity.name}
            </label>
          ))}
        </div>
      </div>

      <Separator />

      <div>
        <h2 className="font-medium">Booking options</h2>
        <div className="mt-3 space-y-2">
          <label className="flex cursor-pointer items-center gap-2 rounded-md px-1.5 py-1 -mx-1.5 text-sm transition-colors hover:bg-muted">
            <Checkbox
              checked={currentFreeCancellation}
              onCheckedChange={() =>
                updateParams({ freeCancellation: currentFreeCancellation ? null : "1" })
              }
            />
            Free cancellation
          </label>
          <label className="flex cursor-pointer items-center gap-2 rounded-md px-1.5 py-1 -mx-1.5 text-sm transition-colors hover:bg-muted">
            <Checkbox
              checked={currentPayLater}
              onCheckedChange={() => updateParams({ payLater: currentPayLater ? null : "1" })}
            />
            Pay later
          </label>
        </div>
      </div>

      <Separator />

      <div>
        <h2 className="font-medium">Room features</h2>
        <div className="mt-3 space-y-2">
          {ROOM_FEATURES.map((feature) => (
            <label key={feature.value} className="flex cursor-pointer items-center gap-2 rounded-md px-1.5 py-1 -mx-1.5 text-sm transition-colors hover:bg-muted">
              <Checkbox
                checked={currentRoomFeatures.includes(feature.value)}
                onCheckedChange={() =>
                  toggleListParam("roomFeatures", feature.value, currentRoomFeatures)
                }
              />
              {feature.label}
            </label>
          ))}
        </div>
      </div>
    </div>
  );
}
