export const siteConfig = {
  name: "VOVACATION",
  tagline: "Your journey starts here.",
  description:
    "Discover, compare, and book hotels, resorts, apartments, villas, and holiday homes worldwide with VOVACATION.",
  url: "https://vovacation.com",
  primaryNav: [
    { label: "Stays", href: "/" },
    { label: "Destinations", href: "/destinations" },
    { label: "Deals", href: "/deals" },
    { label: "Experiences", href: "/experiences" },
    { label: "About", href: "/about" },
  ],
  languages: [
    { code: "en", label: "English" },
    { code: "fr", label: "Français" },
    { code: "rw", label: "Kinyarwanda" },
    { code: "ar", label: "العربية" },
  ],
  currencies: ["USD", "EUR", "GBP", "RWF", "ZAR"],
  social: [
    { label: "Instagram", href: "https://instagram.com/vovacation" },
    { label: "Facebook", href: "https://facebook.com/vovacation" },
    { label: "X", href: "https://x.com/vovacation" },
    { label: "LinkedIn", href: "https://linkedin.com/company/vovacation" },
  ],
  footerLinks: {
    company: [
      { label: "About VOVACATION", href: "/about" },
      { label: "Careers", href: "/careers" },
      { label: "Press", href: "/press" },
    ],
    support: [
      { label: "Help center", href: "/help" },
      { label: "Safety information", href: "/help/safety" },
      { label: "Cancellation options", href: "/help/cancellation" },
      { label: "Contact us", href: "/contact" },
    ],
    partners: [
      { label: "List your property", href: "/partner" },
      { label: "Partner help", href: "/partner/help" },
    ],
    legal: [
      { label: "Privacy", href: "/legal/privacy" },
      { label: "Terms", href: "/legal/terms" },
    ],
  },
} as const;
