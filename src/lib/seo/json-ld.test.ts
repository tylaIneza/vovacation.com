import { describe, expect, it } from "vitest";
import {
  toJsonLd,
  buildOrganizationSchema,
  buildWebSiteSchema,
  buildBreadcrumbSchema,
  buildFAQSchema,
  buildOffer,
  buildReview,
  buildAggregateRating,
} from "./json-ld";

describe("toJsonLd", () => {
  it("escapes </script> sequences so an embedded script tag can't terminate the JSON-LD block early", () => {
    const result = toJsonLd({ name: "</script><script>alert(1)</script>" });
    expect(result).not.toContain("</script>");
    expect(result).toContain("\\u003c/script>");
  });

  it("produces valid JSON once the escape is reversed", () => {
    const data = { a: 1, b: "hello" };
    const result = toJsonLd(data);
    expect(JSON.parse(result.replace(/\\u003c/g, "<"))).toEqual(data);
  });
});

describe("buildOrganizationSchema", () => {
  it("includes an absolute logo URL and every social link as sameAs", () => {
    const schema = buildOrganizationSchema();
    expect(schema["@type"]).toBe("Organization");
    expect(schema.logo).toMatch(/^https:\/\//);
    expect(schema.sameAs.length).toBeGreaterThan(0);
    expect(schema.sameAs.every((url) => url.startsWith("https://"))).toBe(true);
  });
});

describe("buildWebSiteSchema", () => {
  it("includes a SearchAction pointing at /search with the destination query param templated", () => {
    const schema = buildWebSiteSchema();
    expect(schema.potentialAction["@type"]).toBe("SearchAction");
    expect(schema.potentialAction.target.urlTemplate).toContain("/search?destination={search_term_string}");
    expect(schema.potentialAction["query-input"]).toBe("required name=search_term_string");
  });
});

describe("buildBreadcrumbSchema", () => {
  it("assigns 1-based position and resolves each path to an absolute URL", () => {
    const schema = buildBreadcrumbSchema([
      { name: "Home", path: "/" },
      { name: "Hotel Foo", path: "/hotel/foo" },
    ]);
    expect(schema.itemListElement).toHaveLength(2);
    expect(schema.itemListElement[0]).toMatchObject({ position: 1, name: "Home" });
    expect(schema.itemListElement[1]).toMatchObject({ position: 2, name: "Hotel Foo" });
    expect(schema.itemListElement[1].item).toMatch(/^https:\/\/.+\/hotel\/foo$/);
  });
});

describe("buildFAQSchema", () => {
  it("maps each item to a Question/Answer pair", () => {
    const schema = buildFAQSchema([{ question: "Q1?", answer: "A1." }]);
    expect(schema["@type"]).toBe("FAQPage");
    expect(schema.mainEntity[0]).toMatchObject({
      "@type": "Question",
      name: "Q1?",
      acceptedAnswer: { "@type": "Answer", text: "A1." },
    });
  });
});

describe("buildOffer", () => {
  it("defaults availability to InStock as a full schema.org URL", () => {
    const offer = buildOffer({ price: 100, priceCurrency: "USD" });
    expect(offer.availability).toBe("https://schema.org/InStock");
  });

  it("uses the given availability instead of the default", () => {
    const offer = buildOffer({ price: 100, priceCurrency: "USD", availability: "SoldOut" });
    expect(offer.availability).toBe("https://schema.org/SoldOut");
  });

  it("omits optional fields entirely rather than emitting them as undefined/null", () => {
    const offer = buildOffer({ price: 50, priceCurrency: "EUR" });
    expect(offer).not.toHaveProperty("url");
    expect(offer).not.toHaveProperty("name");
    expect(offer).not.toHaveProperty("validThrough");
  });
});

describe("buildReview", () => {
  it("nests author as a Person and defaults bestRating to 5", () => {
    const review = buildReview({ author: "Jane D.", rating: 4, datePublished: "2026-01-01T00:00:00.000Z" });
    expect(review.author).toEqual({ "@type": "Person", name: "Jane D." });
    expect(review.reviewRating).toMatchObject({ "@type": "Rating", ratingValue: 4, bestRating: 5 });
  });
});

describe("buildAggregateRating", () => {
  it("defaults bestRating to 5 when not provided", () => {
    const rating = buildAggregateRating({ ratingValue: 4.6, reviewCount: 12 });
    expect(rating).toEqual({ "@type": "AggregateRating", ratingValue: 4.6, reviewCount: 12, bestRating: 5 });
  });
});
