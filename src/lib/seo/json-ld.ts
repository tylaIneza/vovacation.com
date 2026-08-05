import { siteConfig } from "@/config/site";

/**
 * `<script type="application/ld+json">` bodies containing `</script>` are cut
 * off by the HTML parser (the closing tag ends the script block early), which
 * can also be abused as a stored-XSS escape if untrusted text (a partner's
 * property name/description, a review comment, etc.) contains that sequence.
 * Escaping `<` neutralizes both. Shared here — was previously duplicated
 * inline in hotel/[slug]/page.tsx.
 */
export function toJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export function buildOrganizationSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: siteConfig.name,
    url: siteConfig.url,
    logo: `${siteConfig.url}${siteConfig.logo}`,
    sameAs: siteConfig.social.map((entry) => entry.href),
  };
}

export function buildWebSiteSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: siteConfig.name,
    url: siteConfig.url,
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${siteConfig.url}/search?destination={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };
}

export interface BreadcrumbItem {
  name: string;
  /** Relative path, e.g. "/hotel/some-slug" — resolved against siteConfig.url. */
  path: string;
}

export function buildBreadcrumbSchema(items: BreadcrumbItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: `${siteConfig.url}${item.path}`,
    })),
  };
}

export interface FAQItem {
  question: string;
  answer: string;
}

export function buildFAQSchema(items: FAQItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: item.answer },
    })),
  };
}

export interface OfferInput {
  price: number;
  priceCurrency: string;
  availability?: "InStock" | "SoldOut" | "PreOrder" | "LimitedAvailability";
  url?: string;
  name?: string;
  validFrom?: string;
  validThrough?: string;
}

export function buildOffer(input: OfferInput) {
  return {
    "@type": "Offer",
    price: input.price,
    priceCurrency: input.priceCurrency,
    availability: `https://schema.org/${input.availability ?? "InStock"}`,
    ...(input.url ? { url: input.url } : {}),
    ...(input.name ? { name: input.name } : {}),
    ...(input.validFrom ? { validFrom: input.validFrom } : {}),
    ...(input.validThrough ? { validThrough: input.validThrough } : {}),
  };
}

export interface ReviewInput {
  author: string;
  rating: number;
  bestRating?: number;
  reviewBody?: string;
  datePublished: string;
  headline?: string;
}

export function buildReview(input: ReviewInput) {
  return {
    "@type": "Review",
    author: { "@type": "Person", name: input.author },
    reviewRating: {
      "@type": "Rating",
      ratingValue: input.rating,
      bestRating: input.bestRating ?? 5,
    },
    ...(input.headline ? { name: input.headline } : {}),
    ...(input.reviewBody ? { reviewBody: input.reviewBody } : {}),
    datePublished: input.datePublished,
  };
}

export interface AggregateRatingInput {
  ratingValue: number;
  reviewCount: number;
  bestRating?: number;
}

export function buildAggregateRating(input: AggregateRatingInput) {
  return {
    "@type": "AggregateRating",
    ratingValue: input.ratingValue,
    reviewCount: input.reviewCount,
    bestRating: input.bestRating ?? 5,
  };
}
