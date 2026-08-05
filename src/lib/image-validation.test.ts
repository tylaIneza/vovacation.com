// @vitest-environment node
import { describe, expect, it } from "vitest";
import sharp from "sharp";
import { validateImageBuffer } from "./image-validation";

describe("validateImageBuffer", () => {
  it("accepts a real PNG", async () => {
    const png = await sharp({ create: { width: 4, height: 4, channels: 3, background: "#ffffff" } })
      .png()
      .toBuffer();
    expect(await validateImageBuffer(png)).toEqual({ valid: true });
  });

  it("accepts a real JPEG", async () => {
    const jpeg = await sharp({ create: { width: 4, height: 4, channels: 3, background: "#000000" } })
      .jpeg()
      .toBuffer();
    expect(await validateImageBuffer(jpeg)).toEqual({ valid: true });
  });

  it("rejects an SVG even when correctly formed, since it can carry embedded script", async () => {
    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
    const result = await validateImageBuffer(svg);
    expect(result.valid).toBe(false);
  });

  it("rejects a non-image buffer masquerading as an upload (spoofed extension/MIME)", async () => {
    const notAnImage = Buffer.from("this is definitely not image data, just plain text pretending to be one");
    const result = await validateImageBuffer(notAnImage);
    expect(result.valid).toBe(false);
  });

  it("rejects an empty buffer", async () => {
    const result = await validateImageBuffer(Buffer.alloc(0));
    expect(result.valid).toBe(false);
  });
});
