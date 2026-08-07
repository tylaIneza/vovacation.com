"use client";

import { useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Star, X } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

interface ReviewGalleryProps {
  images: { id: string; url: string; altText: string | null; isCover: boolean }[];
  emptyLabel?: string;
}

/**
 * Pure inspection gallery — no upload/delete/reorder controls, click to
 * enlarge only. Built on the shared Dialog primitive (not a hand-rolled
 * overlay) so focus trapping and Escape-to-close come for free from Radix
 * — matches the pattern already used by property-gallery.tsx's lightbox.
 */
export function ReviewGallery({ images, emptyLabel = "No images submitted" }: ReviewGalleryProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  if (images.length === 0) {
    return <p className="text-sm text-muted-foreground">{emptyLabel}</p>;
  }

  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {images.map((image, index) => (
          <button
            key={image.id}
            type="button"
            onClick={() => setOpenIndex(index)}
            className="group relative aspect-square overflow-hidden rounded-lg bg-muted"
          >
            <Image
              src={image.url}
              alt={image.altText ?? ""}
              fill
              sizes="200px"
              className="object-cover transition-transform group-hover:scale-105"
            />
            {image.isCover ? (
              <span className="absolute left-1.5 top-1.5 flex items-center gap-1 rounded bg-primary px-1.5 py-0.5 text-[10px] font-medium text-white">
                <Star className="h-2.5 w-2.5" /> Cover
              </span>
            ) : null}
          </button>
        ))}
      </div>

      <Dialog open={openIndex !== null} onOpenChange={(open) => !open && setOpenIndex(null)}>
        <DialogContent showCloseButton={false} className="h-[90vh] max-w-4xl border-none bg-black p-0">
          <DialogTitle className="sr-only">Review photo preview</DialogTitle>
          {openIndex !== null ? (
            <>
              <button
                type="button"
                onClick={() => setOpenIndex(null)}
                aria-label="Close preview"
                className="absolute right-4 top-4 z-10 rounded-full bg-white/10 p-2 text-white hover:bg-white/20"
              >
                <X className="h-5 w-5" />
              </button>

              {images.length > 1 ? (
                <>
                  <button
                    type="button"
                    aria-label="Previous image"
                    onClick={() => setOpenIndex((i) => (i === null ? i : (i - 1 + images.length) % images.length))}
                    className="absolute left-4 top-1/2 z-10 -translate-y-1/2 rounded-full bg-white/10 p-2 text-white hover:bg-white/20"
                  >
                    <ChevronLeft className="h-6 w-6" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next image"
                    onClick={() => setOpenIndex((i) => (i === null ? i : (i + 1) % images.length))}
                    className="absolute right-4 top-1/2 z-10 -translate-y-1/2 rounded-full bg-white/10 p-2 text-white hover:bg-white/20"
                  >
                    <ChevronRight className="h-6 w-6" />
                  </button>
                </>
              ) : null}

              <div className="relative h-full w-full">
                <Image
                  src={images[openIndex].url}
                  alt={images[openIndex].altText ?? ""}
                  fill
                  sizes="90vw"
                  className="object-contain"
                />
              </div>
              <p className="absolute bottom-4 left-1/2 -translate-x-1/2 text-sm text-white/70">
                {openIndex + 1} / {images.length}
              </p>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}
