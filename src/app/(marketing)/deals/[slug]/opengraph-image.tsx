import { ImageResponse } from "next/og";
import { getDealBySlug } from "@/services/deal.service";
import { loadOgFonts, OG_IMAGE_SIZE } from "@/lib/seo/og-fonts";
import { ogTemplate } from "@/lib/seo/og-template";

export const alt = "Deal preview";
export const size = OG_IMAGE_SIZE;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const deal = await getDealBySlug(slug);
  const fonts = await loadOgFonts();

  if (!deal) {
    return new ImageResponse(ogTemplate({ eyebrow: "Deal", title: "Deal not found" }), { ...size, fonts });
  }

  return new ImageResponse(
    ogTemplate({
      eyebrow: deal.discountPct ? `Deal · ${deal.discountPct}% off` : "Deal",
      title: deal.title,
      subtitle: `${deal.property.name} — ${deal.property.city.name}, ${deal.property.city.country.name}`,
      imageUrl: deal.image ?? undefined,
    }),
    { ...size, fonts },
  );
}
