"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Star, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  uploadMyPropertyImage,
  deleteMyPropertyImage,
  setMyCoverImage,
} from "@/actions/partner/property.actions";
import type { getMyPropertyById } from "@/services/partner/property.service";

type PartnerPropertyDetail = NonNullable<Awaited<ReturnType<typeof getMyPropertyById>>>;

export function ImageManager({
  propertyId,
  images,
}: {
  propertyId: string;
  images: PartnerPropertyDetail["images"];
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploading(true);
    const formData = new FormData();
    formData.set("file", file);
    const result = await uploadMyPropertyImage(propertyId, formData);
    setUploading(false);
    event.target.value = "";

    if (!result.success) {
      toast.error(result.error);
      return;
    }
    router.refresh();
  }

  async function handleDelete(imageId: string) {
    const result = await deleteMyPropertyImage(imageId, propertyId);
    if (!result.success) {
      toast.error(result.error);
      return;
    }
    router.refresh();
  }

  async function handleSetCover(imageId: string) {
    const result = await setMyCoverImage(imageId, propertyId);
    if (!result.success) {
      toast.error(result.error);
      return;
    }
    router.refresh();
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {images.map((image) => (
          <div key={image.id} className="group relative aspect-square overflow-hidden rounded-lg bg-muted">
            <Image src={image.url} alt={image.altText ?? ""} fill sizes="150px" className="object-cover" />
            {image.isCover ? (
              <span className="absolute left-1.5 top-1.5 rounded bg-primary px-1.5 py-0.5 text-[10px] font-medium text-white">
                Cover
              </span>
            ) : null}
            <div className="absolute inset-0 flex items-end justify-end gap-1 bg-black/0 p-1.5 opacity-0 transition-opacity group-hover:bg-black/20 group-hover:opacity-100">
              {!image.isCover ? (
                <button
                  type="button"
                  onClick={() => handleSetCover(image.id)}
                  aria-label="Set as cover"
                  className="rounded-full bg-white/90 p-1.5"
                >
                  <Star className="h-3.5 w-3.5" />
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => handleDelete(image.id)}
                aria-label="Delete image"
                className="rounded-full bg-white/90 p-1.5 text-destructive"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}

        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className={cn(
            "flex aspect-square flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-border text-xs text-muted-foreground hover:bg-muted",
          )}
        >
          <Upload className="h-4 w-4" />
          {uploading ? "Uploading…" : "Add photo"}
        </button>
      </div>
      <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
    </div>
  );
}
