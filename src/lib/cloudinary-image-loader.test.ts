import { describe, expect, it } from "vitest";
import cloudinaryImageLoader from "./cloudinary-image-loader";

describe("cloudinaryImageLoader", () => {
  it("inserts f_auto/q_auto/w_{width} right after /image/upload/", () => {
    const src = "https://res.cloudinary.com/ftlt3df1/image/upload/v1785502278/vovacation/properties/abc/photo.jpg";
    const result = cloudinaryImageLoader({ src, width: 800 });
    expect(result).toBe(
      "https://res.cloudinary.com/ftlt3df1/image/upload/f_auto,q_auto,w_800/v1785502278/vovacation/properties/abc/photo.jpg",
    );
  });

  it("uses the requested quality when provided instead of q_auto", () => {
    const src = "https://res.cloudinary.com/demo/image/upload/beach";
    const result = cloudinaryImageLoader({ src, width: 400, quality: 60 });
    expect(result).toBe("https://res.cloudinary.com/demo/image/upload/f_auto,q_60,w_400/beach");
  });

  it("passes through a non-Cloudinary URL unchanged rather than risk breaking it", () => {
    const src = "https://example.com/some/other/image.png";
    expect(cloudinaryImageLoader({ src, width: 800 })).toBe(src);
  });

  it("passes through a local/relative path unchanged", () => {
    expect(cloudinaryImageLoader({ src: "/icon.svg", width: 32 })).toBe("/icon.svg");
  });

  it("works with any Cloudinary cloud name, not just this app's configured one", () => {
    // Seed data intentionally uses Cloudinary's own public demo account —
    // the loader must not hardcode this app's CLOUDINARY_CLOUD_NAME.
    const src = "https://res.cloudinary.com/some-other-cloud/image/upload/sample";
    const result = cloudinaryImageLoader({ src, width: 200 });
    expect(result).toContain("res.cloudinary.com/some-other-cloud/image/upload/f_auto,q_auto,w_200/sample");
  });
});
