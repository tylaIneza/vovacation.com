// @vitest-environment node
// Touches the real dev database — see api/health/route.test.ts for why
// this needs the node environment instead of the project's jsdom default.
import { describe, expect, it } from "vitest";
import { searchProperties } from "./search.service";
import { parseSearchFilters } from "@/types/search";

function filters(overrides: Partial<ReturnType<typeof parseSearchFilters>> = {}) {
  return { ...parseSearchFilters({}), ...overrides };
}

describe("searchProperties", () => {
  it("returns a real total (via count()), not the size of a truncated candidate list", async () => {
    const result = await searchProperties(filters());
    expect(result.total).toBeGreaterThanOrEqual(result.results.length);
    expect(result.pageSize).toBe(12);
  });

  it("paginates: page 2 returns a disjoint set from page 1 when there's enough data", async () => {
    const page1 = await searchProperties(filters({ page: 1 }));
    if (page1.total <= page1.pageSize) return; // not enough data locally to meaningfully test page 2
    const page2 = await searchProperties(filters({ page: 2 }));
    const page1Ids = new Set(page1.results.map((r) => r.id));
    for (const result of page2.results) expect(page1Ids.has(result.id)).toBe(false);
  });

  it("the default 'recommended' sort is ordered featured-first, matching the DB orderBy", async () => {
    const result = await searchProperties(filters({ sort: "recommended" }));
    let sawUnfeatured = false;
    for (const r of result.results) {
      const property = await import("@/lib/prisma").then(({ prisma }) =>
        prisma.property.findUniqueOrThrow({ where: { id: r.id }, select: { featured: true } }),
      );
      if (!property.featured) sawUnfeatured = true;
      else expect(sawUnfeatured).toBe(false); // a featured result must never appear after an unfeatured one
    }
  });

  it("price_low sort actually sorts ascending by price", async () => {
    const result = await searchProperties(filters({ sort: "price_low" }));
    const prices = result.results.map((r) => r.pricePerNight?.amount ?? Infinity);
    const sorted = [...prices].sort((a, b) => a - b);
    expect(prices).toEqual(sorted);
  });

  it("only returns APPROVED, publicly bookable properties", async () => {
    const result = await searchProperties(filters());
    const { prisma } = await import("@/lib/prisma");
    for (const r of result.results) {
      const property = await prisma.property.findUniqueOrThrow({ where: { id: r.id }, select: { status: true, deletedAt: true } });
      expect(property.status).toBe("APPROVED");
      expect(property.deletedAt).toBeNull();
    }
  });

  it("room feature filter ('suite') only returns properties with a matching room, verified against the DB", async () => {
    const result = await searchProperties(filters({ roomFeatures: ["suite"] }));
    const { prisma } = await import("@/lib/prisma");
    for (const r of result.results) {
      const rooms = await prisma.room.findMany({ where: { propertyId: r.id }, select: { name: true } });
      expect(rooms.some((room) => room.name.toLowerCase().includes("suite"))).toBe(true);
    }
  });

  it("gracefully returns an empty result set rather than throwing when nothing matches", async () => {
    const result = await searchProperties(filters({ destination: "Nowhereville-Nonexistent-Xyz123" }));
    expect(result).toEqual({ results: [], total: 0, page: 1, pageSize: 12 });
  });
});
