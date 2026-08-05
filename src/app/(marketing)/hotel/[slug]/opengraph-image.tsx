import { ImageResponse } from "next/og";
import { getPropertyBySlug } from "@/services/property.service";
import { getPropertyRatings } from "@/services/review.service";
import { loadOgFonts, OG_IMAGE_SIZE } from "@/lib/seo/og-fonts";
import { ogTemplate } from "@/lib/seo/og-template";

export const alt = "Property preview";
export const size = OG_IMAGE_SIZE;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const property = await getPropertyBySlug(slug);
  const fonts = await loadOgFonts();

  if (!property) {
    return new ImageResponse(ogTemplate({ eyebrow: "Hotel", title: "Property not found" }), { ...size, fonts });
  }

  const ratings = await getPropertyRatings([property.id]);
  const rating = ratings.get(property.id);
  const lowestPrice = property.rooms
    .map((room) => room.pricePerNight.toNumber())
    .sort((a, b) => a - b)[0];
  const currency = property.rooms[0]?.currency;

  const metaParts = [
    rating && rating.count > 0 ? `★ ${rating.average.toFixed(1)} (${rating.count})` : null,
    lowestPrice !== undefined ? `From ${currency ?? ""} ${lowestPrice}/night` : null,
  ].filter(Boolean);

  return new ImageResponse(
    ogTemplate({
      eyebrow: "Hotel",
      title: property.name,
      subtitle: `${property.city.name}, ${property.country.name}`,
      meta: metaParts.join("  ·  "),
      imageUrl: property.images[0]?.url,
    }),
    { ...size, fonts },
  );
}
