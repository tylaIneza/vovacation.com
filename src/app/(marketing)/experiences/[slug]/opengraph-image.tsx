import { ImageResponse } from "next/og";
import { getExperienceBySlug } from "@/services/experience.service";
import { loadOgFonts, OG_IMAGE_SIZE } from "@/lib/seo/og-fonts";
import { ogTemplate } from "@/lib/seo/og-template";

export const alt = "Experience preview";
export const size = OG_IMAGE_SIZE;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const experience = await getExperienceBySlug(slug);
  const fonts = await loadOgFonts();

  if (!experience) {
    return new ImageResponse(ogTemplate({ eyebrow: "Experience", title: "Experience not found" }), { ...size, fonts });
  }

  const coverImage = experience.images[0]?.url ?? experience.image ?? undefined;

  return new ImageResponse(
    ogTemplate({
      eyebrow: "Experience",
      title: experience.title,
      subtitle: `${experience.city.name}, ${experience.city.country.name}`,
      meta: `From ${experience.currency} ${experience.pricePerPerson.toNumber()}/person`,
      imageUrl: coverImage,
    }),
    { ...size, fonts },
  );
}
