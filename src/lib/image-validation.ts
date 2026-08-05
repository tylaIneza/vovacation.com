import sharp from "sharp";

const ALLOWED_FORMATS = new Set(["jpeg", "png", "webp", "gif", "avif", "tiff"]);

/**
 * The `file.type.startsWith("image/")` check every upload action already
 * does only trusts the browser-supplied MIME string, which is trivially
 * spoofable in a crafted request. This instead asks sharp (already a
 * dependency — see scripts/generate-icons.mjs) to actually decode the
 * buffer's real file signature, the same way it would before transcoding —
 * so a renamed non-image, a corrupt file, or an SVG (which can carry
 * embedded script and is explicitly rejected here) never reaches Cloudinary
 * labeled as a safe image.
 */
export async function validateImageBuffer(buffer: Buffer): Promise<{ valid: true } | { valid: false; error: string }> {
  let metadata;
  try {
    metadata = await sharp(buffer).metadata();
  } catch {
    return { valid: false, error: "This file doesn't look like a valid image" };
  }

  if (metadata.format === "svg") {
    return { valid: false, error: "SVG images aren't supported" };
  }
  if (!metadata.format || !ALLOWED_FORMATS.has(metadata.format)) {
    return { valid: false, error: "Unsupported image format" };
  }

  return { valid: true };
}
