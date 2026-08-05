"use client";

/**
 * next/image's built-in optimizer proxies every image through the Next.js
 * server (/_next/image) to resize/reformat it — redundant work here, since
 * every image this app renders is already served by Cloudinary, which does
 * the exact same job (and better: `f_auto` content-negotiates AVIF/WebP/JPEG
 * per-browser, vs. next/image's static `images.formats` list) at its own
 * CDN edge. Wired in as the global loader (next.config.ts `images.loader:
 * "custom"`) so the browser fetches directly from Cloudinary — one fewer
 * hop, no Next.js server CPU spent re-encoding images Cloudinary already
 * transforms on request.
 */
const CLOUDINARY_UPLOAD_MARKER = "/image/upload/";

export default function cloudinaryImageLoader({
  src,
  width,
  quality,
}: {
  src: string;
  width: number;
  quality?: number;
}): string {
  if (!src.includes("res.cloudinary.com") || !src.includes(CLOUDINARY_UPLOAD_MARKER)) {
    // Not a Cloudinary delivery URL — pass through unchanged rather than
    // risk breaking a future non-Cloudinary image source.
    return src;
  }

  const [prefix, suffix] = src.split(CLOUDINARY_UPLOAD_MARKER);
  const transform = `f_auto,q_${quality ?? "auto"},w_${width}`;
  return `${prefix}${CLOUDINARY_UPLOAD_MARKER}${transform}/${suffix}`;
}
