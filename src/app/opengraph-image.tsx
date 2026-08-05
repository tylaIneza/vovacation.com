import { ImageResponse } from "next/og";
import { siteConfig } from "@/config/site";
import { loadOgFonts, OG_IMAGE_SIZE } from "@/lib/seo/og-fonts";
import { ogTemplate } from "@/lib/seo/og-template";

export const alt = siteConfig.name;
export const size = OG_IMAGE_SIZE;
export const contentType = "image/png";

// Applies to any route that doesn't have its own opengraph-image.tsx
// (segment-local files always take precedence over this root one).
export default async function Image() {
  const fonts = await loadOgFonts();

  return new ImageResponse(
    ogTemplate({
      eyebrow: siteConfig.tagline,
      title: siteConfig.name,
      subtitle: siteConfig.description,
    }),
    { ...size, fonts },
  );
}
