"use client";

import { useState } from "react";
import Image from "next/image";
import { Expand, X } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { blurDataURL } from "@/lib/image-placeholder";

interface PropertyGalleryProps {
  images: { url: string; altText: string | null }[];
  propertyName: string;
}

export function PropertyGallery({ images, propertyName }: PropertyGalleryProps) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const photos = images.length > 0 ? images : [{ url: "", altText: propertyName }];

  return (
    <>
      {/* Mobile: swipeable strip */}
      <div className="flex snap-x snap-mandatory gap-2 overflow-x-auto sm:hidden">
        {photos.map((image, index) => (
          <button
            key={image.url + index}
            type="button"
            onClick={() => setLightboxIndex(index)}
            className="relative h-56 w-full shrink-0 snap-center overflow-hidden rounded-lg bg-muted"
          >
            {image.url ? (
              <Image
                src={image.url}
                alt={image.altText ?? propertyName}
                fill
                sizes="100vw"
                priority={index === 0}
                className="object-cover"
                placeholder="blur"
                blurDataURL={blurDataURL()}
              />
            ) : (
              <div className="h-full w-full bg-gradient-to-br from-primary-200 to-green-200" />
            )}
          </button>
        ))}
      </div>

      {/* Desktop: hero + thumbnail grid — a single photo gets the full
          width instead of leaving the other half of the grid blank, which
          is common for newly-listed properties with only one photo so far. */}
      <div
        className={cn("hidden gap-2 sm:grid", photos.length > 1 ? "grid-cols-4 grid-rows-2" : "grid-cols-1")}
        style={{ height: 420 }}
      >
        <button
          type="button"
          onClick={() => setLightboxIndex(0)}
          className={cn(
            "relative overflow-hidden bg-muted",
            photos.length > 1 ? "col-span-2 row-span-2 rounded-l-xl" : "rounded-xl",
          )}
        >
          {photos[0]?.url ? (
            <Image
              src={photos[0].url}
              alt={photos[0].altText ?? propertyName}
              fill
              sizes="50vw"
              priority
              className="object-cover"
              placeholder="blur"
              blurDataURL={blurDataURL()}
            />
          ) : (
            <div className="h-full w-full bg-gradient-to-br from-primary-200 to-green-200" />
          )}
        </button>
        {photos.slice(1, 5).map((image, index) => (
          <button
            key={image.url + index}
            type="button"
            onClick={() => setLightboxIndex(index + 1)}
            className={cn(
              "relative overflow-hidden bg-muted",
              index === 1 && "rounded-tr-xl",
              index === 3 && "rounded-br-xl",
            )}
          >
            <Image
              src={image.url}
              alt={image.altText ?? propertyName}
              fill
              sizes="25vw"
              className="object-cover"
              placeholder="blur"
              blurDataURL={blurDataURL()}
            />
            {index === 3 && photos.length > 5 ? (
              <div className="absolute inset-0 flex items-center justify-center gap-1.5 bg-black/50 text-sm font-medium text-white">
                <Expand className="h-4 w-4" />+{photos.length - 5} photos
              </div>
            ) : null}
          </button>
        ))}
        {photos.length > 1 && photos.length < 5
          ? Array.from({ length: 5 - photos.length }).map((_, index) => {
              const slotIndex = photos.length - 1 + index;
              return (
                <div
                  key={`empty-${index}`}
                  className={cn(
                    "flex items-center justify-center bg-muted/50 text-muted-foreground",
                    slotIndex === 1 && "rounded-tr-xl",
                    slotIndex === 3 && "rounded-br-xl",
                  )}
                >
                  <Expand className="h-5 w-5 opacity-40" aria-hidden="true" />
                </div>
              );
            })
          : null}
      </div>

      <Dialog open={lightboxIndex !== null} onOpenChange={(open) => !open && setLightboxIndex(null)}>
        <DialogContent
          showCloseButton={false}
          className="h-[90vh] max-w-5xl border-none bg-black p-0"
        >
          <DialogTitle className="sr-only">{propertyName} photos</DialogTitle>
          <button
            type="button"
            onClick={() => setLightboxIndex(null)}
            aria-label="Close photo gallery"
            className="absolute right-4 top-4 z-10 rounded-full bg-black/50 p-2 text-white"
          >
            <X className="h-5 w-5" />
          </button>
          {lightboxIndex !== null && photos[lightboxIndex]?.url ? (
            <div className="relative h-full w-full">
              <Image
                src={photos[lightboxIndex].url}
                alt={photos[lightboxIndex].altText ?? propertyName}
                fill
                sizes="90vw"
                className="object-contain"
                placeholder="blur"
                blurDataURL={blurDataURL()}
              />
            </div>
          ) : null}
          <div className="flex snap-x gap-2 overflow-x-auto p-3">
            {photos.map((image, index) => (
              <button
                key={image.url + index}
                type="button"
                onClick={() => setLightboxIndex(index)}
                className={cn(
                  "relative h-16 w-24 shrink-0 snap-start overflow-hidden rounded-md border-2",
                  lightboxIndex === index ? "border-white" : "border-transparent opacity-70",
                )}
              >
                <Image src={image.url} alt="" fill sizes="96px" className="object-cover" />
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
