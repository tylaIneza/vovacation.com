/**
 * A tiny inline SVG "shimmer" used as `next/image`'s `blurDataURL` for
 * every Cloudinary-hosted photo (property/room/destination galleries) —
 * these are remote images, so `placeholder="blur"` needs an explicit
 * `blurDataURL` (Next can only auto-generate one for local/static
 * imports). Generating a *real* per-image blur (fetching and
 * base64-encoding a tiny Cloudinary thumbnail at request time, or storing
 * one per Image row at upload time) is real additional infrastructure —
 * a shared shimmer is the standard, low-cost middle ground: it still
 * prevents layout shift and the jarring pop-in of a blank box, without a
 * server round-trip or a schema change per image.
 */
function shimmerSvg(width: number, height: number): string {
  return `
<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="g">
      <stop stop-color="#eef1ef" offset="20%" />
      <stop stop-color="#e2e6e3" offset="50%" />
      <stop stop-color="#eef1ef" offset="70%" />
    </linearGradient>
  </defs>
  <rect width="${width}" height="${height}" fill="#eef1ef" />
  <rect width="${width}" height="${height}" fill="url(#g)" />
</svg>`;
}

function toBase64(str: string): string {
  // btoa is available in both the Edge runtime and the browser; Buffer
  // isn't guaranteed in Edge, so this avoids depending on it.
  return typeof window === "undefined" ? Buffer.from(str).toString("base64") : window.btoa(str);
}

export function blurDataURL(width = 400, height = 300): string {
  return `data:image/svg+xml;base64,${toBase64(shimmerSvg(width, height))}`;
}
