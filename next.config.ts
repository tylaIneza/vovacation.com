import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "res.cloudinary.com" },
    ],
  },
  experimental: {
    serverActions: {
      // Property/experience images are validated against an 8MB cap in the
      // actions themselves (see MAX_IMAGE_BYTES) — this must be at least
      // that large or uploads get rejected by the framework before that
      // check ever runs. Next's default is 1MB.
      bodySizeLimit: "10mb",
    },
  },
};

export default nextConfig;
