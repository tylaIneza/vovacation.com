export const siteConfig = {
  name: "VOVACATION",
  tagline: "Your journey starts here.",
  description:
    "Discover, compare, and book hotels, resorts, apartments, villas, and holiday homes worldwide with VOVACATION.",
  url: "https://vovacation.com",
  // Used by Organization JSON-LD (src/lib/seo/json-ld.ts) — apple-icon.png
  // is the only square, decently-sized image already in the app.
  logo: "/apple-icon.png",
  social: [
    { label: "Instagram", href: "https://instagram.com/vovacation" },
    { label: "Facebook", href: "https://facebook.com/vovacation" },
    { label: "X", href: "https://x.com/vovacation" },
    { label: "LinkedIn", href: "https://linkedin.com/company/vovacation" },
  ],
} as const;
