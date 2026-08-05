import type { NextConfig } from "next";

/**
 * Every source listed here is a real, checked dependency of this app, not a
 * generic template: res.cloudinary.com serves property/room/avatar images
 * (see next.config.ts images.remotePatterns below), *.tile.openstreetmap.org
 * serves the property map's tiles (src/components/map/leaflet-map.tsx),
 * fonts are self-hosted at build time by next/font (no external font host
 * needed). Stripe Checkout and Google OAuth are both full-page redirects,
 * not embedded scripts/iframes/XHR from the browser, so neither needs an
 * entry here. 'unsafe-inline' on script/style is a deliberate, documented
 * tradeoff — Next's hydration bootstrap and the JSON-LD block on the hotel
 * page (see hotel/[slug]/page.tsx) both need it; a nonce-based CSP would
 * remove it but requires per-request middleware, which is a larger change
 * than this pass — see the README's security section.
 */
// React's dev mode calls eval() itself for Fast Refresh/stack-trace
// reconstruction (never in production — confirmed via the exact console
// warning this produced before 'unsafe-eval' was added here: "React will
// never use eval() in production mode"). Without it, this CSP silently
// broke hydration/Fast Refresh across the whole app in `next dev` — caught
// by e2e/booking.spec.ts hanging on a client component that depends on
// working hydration. Scoped to development only so production keeps the
// stricter policy.
const isDev = process.env.NODE_ENV !== "production";

const CSP = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: https://res.cloudinary.com https://*.tile.openstreetmap.org",
  "font-src 'self' data:",
  `connect-src 'self'${isDev ? " ws:" : ""}`,
  "frame-src 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "frame-ancestors 'none'",
].join("; ");

const nextConfig: NextConfig = {
  output: "standalone",
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "res.cloudinary.com" },
    ],
    // Every image this app renders is already served by Cloudinary — this
    // skips Next's own server-side resize/reformat proxy in favor of asking
    // Cloudinary's CDN directly (see cloudinary-image-loader.ts for why).
    loader: "custom",
    loaderFile: "./src/lib/cloudinary-image-loader.ts",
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
  // Structural/typo-shaped redirects only (plural route, someone typed the
  // singular). This app is greenfield — there's no prior indexed URL
  // structure to migrate from, so there's nothing to redirect from yet on
  // that front. A real future need — 301ing an old slug to a new one after
  // an admin/partner renames a property/deal/experience/destination — would
  // need to know the old slug somewhere, which this app doesn't track today
  // (no slug-history field). That's a real, if small, schema addition
  // ("never change the schema unless necessary" — it genuinely isn't yet,
  // since no rename has ever happened in this data), left as a documented
  // follow-up rather than spec'd speculatively here.
  async redirects() {
    return [
      { source: "/hotels/:slug", destination: "/hotel/:slug", permanent: true },
      { source: "/destination/:slug", destination: "/destinations/:slug", permanent: true },
      { source: "/experience/:slug", destination: "/experiences/:slug", permanent: true },
      { source: "/deal/:slug", destination: "/deals/:slug", permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: CSP },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // geolocation=(self): src/components/property/location-picker.tsx
          // uses navigator.geolocation for the partner property form's
          // auto-fill — every other powerful feature is unused and denied.
          { key: "Permissions-Policy", value: "geolocation=(self), camera=(), microphone=(), payment=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
