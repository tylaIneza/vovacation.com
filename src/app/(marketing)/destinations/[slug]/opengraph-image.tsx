import { ImageResponse } from "next/og";
import { getDestinationBySlug } from "@/services/destination.service";
import { loadOgFonts, OG_IMAGE_SIZE } from "@/lib/seo/og-fonts";
import { ogTemplate } from "@/lib/seo/og-template";

export const alt = "Destination preview";
export const size = OG_IMAGE_SIZE;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const destination = await getDestinationBySlug(slug);
  const fonts = await loadOgFonts();

  if (!destination) {
    return new ImageResponse(ogTemplate({ eyebrow: "Destination", title: "Destination not found" }), { ...size, fonts });
  }

  return new ImageResponse(
    ogTemplate({
      eyebrow: "Destination",
      title: destination.title,
      subtitle: destination.countryName,
      meta: `${destination.propertyCount} propert${destination.propertyCount === 1 ? "y" : "ies"} available`,
      imageUrl: destination.image ?? undefined,
    }),
    { ...size, fonts },
  );
}
