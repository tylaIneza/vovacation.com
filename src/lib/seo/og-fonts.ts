import { readFile } from "node:fs/promises";
import { join } from "node:path";

/**
 * next/font/google (used for on-page rendering, see src/app/layout.tsx) only
 * produces CSS + hashed files inside Next's build cache — not a stable path
 * `ImageResponse`/satori can read a font binary from. These are static
 * (non-variable) instances of the same two families, vendored once via
 * fonttools (satori's bundled font parser can't parse the raw Google Fonts
 * variable TTFs — confirmed by reproducing a crash in its `fvar` table
 * parser before adding these).
 */
async function loadFont(filename: string) {
  return readFile(join(process.cwd(), "src/assets/fonts", filename));
}

export async function loadOgFonts() {
  const [jakartaBold, jakartaSemiBold, interRegular, interMedium] = await Promise.all([
    loadFont("PlusJakartaSans-Bold.ttf"),
    loadFont("PlusJakartaSans-SemiBold.ttf"),
    loadFont("Inter-Regular.ttf"),
    loadFont("Inter-Medium.ttf"),
  ]);

  return [
    { name: "Jakarta", data: jakartaBold, weight: 700 as const, style: "normal" as const },
    { name: "Jakarta", data: jakartaSemiBold, weight: 600 as const, style: "normal" as const },
    { name: "Inter", data: interRegular, weight: 400 as const, style: "normal" as const },
    { name: "Inter", data: interMedium, weight: 500 as const, style: "normal" as const },
  ];
}

export const OG_IMAGE_SIZE = { width: 1200, height: 630 };
