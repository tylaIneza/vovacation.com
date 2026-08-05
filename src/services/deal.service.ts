import { prisma } from "@/lib/prisma";
import type { DealCategory } from "@prisma/client";

const dealInclude = {
  property: {
    select: {
      name: true,
      slug: true,
      city: { select: { name: true, country: { select: { name: true } } } },
    },
  },
} as const;

export async function getActiveDeals(category?: DealCategory) {
  try {
    return await prisma.deal.findMany({
      where: {
        active: true,
        category,
        property: { deletedAt: null, status: "APPROVED" },
      },
      orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
      include: dealInclude,
    });
  } catch {
    return [];
  }
}

export async function getFeaturedDeals(limit = 3) {
  try {
    return await prisma.deal.findMany({
      where: { active: true, featured: true, property: { deletedAt: null, status: "APPROVED" } },
      orderBy: { createdAt: "desc" },
      take: limit,
      include: dealInclude,
    });
  } catch {
    return [];
  }
}

export async function getDealBySlug(slug: string) {
  try {
    return await prisma.deal.findFirst({
      where: { slug, active: true, property: { deletedAt: null, status: "APPROVED" } },
      // Detail page only — the room prices are needed for the deal's Offer
      // JSON-LD (src/app/(marketing)/deals/[slug]/page.tsx), not worth
      // fetching on every row of the list views above.
      include: {
        property: {
          select: {
            name: true,
            slug: true,
            city: { select: { name: true, country: { select: { name: true } } } },
            rooms: {
              where: { status: "AVAILABLE", deletedAt: null },
              orderBy: { pricePerNight: "asc" },
              take: 1,
              select: { pricePerNight: true, currency: true },
            },
          },
        },
      },
    });
  } catch {
    return null;
  }
}

export type PublicDeal = Awaited<ReturnType<typeof getActiveDeals>>[number];
