import type { PropertyType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getPropertyRatings } from "@/services/review.service";
import { publiclyBookableFilter } from "@/lib/property-visibility";
import { cached, CACHE_KEYS, CACHE_TTL_SECONDS } from "@/lib/cache";

export async function getFeaturedProperties(limit = 8) {
  return cached(`${CACHE_KEYS.featuredProperties}:${limit}`, CACHE_TTL_SECONDS.medium, () =>
    getFeaturedPropertiesUncached(limit),
  );
}

async function getFeaturedPropertiesUncached(limit: number) {
  try {
    const properties = await prisma.property.findMany({
      where: { status: "APPROVED", deletedAt: null, ...publiclyBookableFilter() },
      take: limit,
      orderBy: [{ featured: "desc" }, { starRating: "desc" }, { createdAt: "desc" }],
      include: {
        city: { select: { name: true } },
        country: { select: { name: true } },
        images: { orderBy: { order: "asc" }, take: 1 },
        rooms: {
          where: { status: "AVAILABLE", deletedAt: null },
          orderBy: { pricePerNight: "asc" },
          take: 1,
          select: { pricePerNight: true, currency: true },
        },
      },
    });

    const ratings = await getPropertyRatings(properties.map((p) => p.id));

    return properties.map((p) => ({
      id: p.id,
      name: p.name,
      slug: p.slug,
      type: p.propertyType,
      starRating: p.starRating,
      cityName: p.city.name,
      countryName: p.country.name,
      coverImage: p.images[0]?.url ?? null,
      fromPrice: p.rooms[0]
        ? { amount: p.rooms[0].pricePerNight.toNumber(), currency: p.rooms[0].currency }
        : null,
      rating: ratings.get(p.id) ?? { average: 0, count: 0 },
    }));
  } catch {
    // No reachable database yet (local dev without MySQL provisioned) —
    // render an empty state instead of failing the request.
    return [];
  }
}

export type FeaturedProperty = Awaited<ReturnType<typeof getFeaturedProperties>>[number];

export async function getSimilarProperties(property: {
  id: string;
  cityId: string;
  propertyType: PropertyType;
}, limit = 4) {
  try {
    const properties = await prisma.property.findMany({
      where: {
        status: "APPROVED",
        deletedAt: null,
        id: { not: property.id },
        OR: [{ cityId: property.cityId }, { propertyType: property.propertyType }],
        ...publiclyBookableFilter(),
      },
      take: limit,
      orderBy: [{ featured: "desc" }, { starRating: "desc" }],
      include: {
        city: { select: { name: true } },
        country: { select: { name: true } },
        images: { orderBy: { order: "asc" }, take: 1 },
        rooms: {
          where: { status: "AVAILABLE", deletedAt: null },
          orderBy: { pricePerNight: "asc" },
          take: 1,
          select: { pricePerNight: true, currency: true },
        },
      },
    });

    const ratings = await getPropertyRatings(properties.map((p) => p.id));

    return properties.map((p) => ({
      id: p.id,
      name: p.name,
      slug: p.slug,
      type: p.propertyType,
      starRating: p.starRating,
      cityName: p.city.name,
      countryName: p.country.name,
      coverImage: p.images[0]?.url ?? null,
      fromPrice: p.rooms[0]
        ? { amount: p.rooms[0].pricePerNight.toNumber(), currency: p.rooms[0].currency }
        : null,
      rating: ratings.get(p.id) ?? { average: 0, count: 0 },
    }));
  } catch {
    return [];
  }
}

export async function getPropertyBySlug(slug: string) {
  try {
    return await prisma.property.findFirst({
      where: { slug, status: "APPROVED", deletedAt: null, ...publiclyBookableFilter() },
      include: {
        city: { select: { id: true, name: true, latitude: true, longitude: true } },
        country: { select: { id: true, name: true } },
        images: { orderBy: { order: "asc" } },
        amenities: { include: { amenity: true } },
        owner: { select: { id: true, firstName: true, lastName: true, avatar: true, createdAt: true } },
        rooms: {
          where: { deletedAt: null },
          orderBy: { pricePerNight: "asc" },
          include: { images: { orderBy: { order: "asc" } } },
        },
      },
    });
  } catch {
    return null;
  }
}

export type PropertyDetail = NonNullable<Awaited<ReturnType<typeof getPropertyBySlug>>>;
