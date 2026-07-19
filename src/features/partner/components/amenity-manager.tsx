"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Checkbox } from "@/components/ui/checkbox";
import { toggleMyAmenity } from "@/actions/partner/property.actions";

interface AmenityManagerProps {
  propertyId: string;
  allAmenities: { id: string; name: string }[];
  selectedIds: string[];
}

export function AmenityManager({ propertyId, allAmenities, selectedIds }: AmenityManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handleToggle(amenityId: string, enabled: boolean) {
    startTransition(async () => {
      const result = await toggleMyAmenity(propertyId, amenityId, enabled);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      router.refresh();
    });
  }

  return (
    <div className="grid grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-3">
      {allAmenities.map((amenity) => (
        <label key={amenity.id} className="flex items-center gap-2 text-sm">
          <Checkbox
            checked={selectedIds.includes(amenity.id)}
            disabled={isPending}
            onCheckedChange={(checked) => handleToggle(amenity.id, checked === true)}
          />
          {amenity.name}
        </label>
      ))}
    </div>
  );
}
