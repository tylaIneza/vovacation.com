import type { MetadataRoute } from "next";
import { siteConfig } from "@/config/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/admin",
        "/partner/dashboard",
        "/partner/onboarding",
        "/dashboard",
        "/api",
        "/checkout",
        "/booking",
        "/experiences/checkout",
        "/experiences/confirmation",
      ],
    },
    sitemap: `${siteConfig.url}/sitemap.xml`,
  };
}
