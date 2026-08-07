import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";
import { publiclyBookableFilter } from "@/lib/property-visibility";
import { cached, CACHE_KEYS, CACHE_TTL_SECONDS } from "@/lib/cache";

/**
 * Tagged "destinations" rather than revalidated by path: this same data
 * backs both the homepage's PopularDestinations section and the
 * /destinations listing page, so a single revalidateTag("destinations")
 * call from admin/destination.actions.ts invalidates both without having
 * to enumerate every consuming route. Property counts are folded into the
 * same cache entry — they only change when a property's approval/inventory
 * status changes, which is far less frequent than the 1hr revalidate
 * window already buys, so a dedicated tag for those isn't worth the
 * complexity.
 */
export const getPopularDestinations = unstable_cache(
  async (limit = 12) => fetchPopularDestinations(limit),
  ["popular-destinations"],
  { tags: ["destinations"], revalidate: 3600 },
);

async function fetchPopularDestinations(limit: number) {
  try {
    const destinations = await prisma.destination.findMany({
      take: limit,
      orderBy: { featured: "desc" },
      select: {
        id: true,
        title: true,
        slug: true,
        image: true,
        city: {
          select: {
            id: true,
            name: true,
            country: { select: { id: true, name: true, code: true } },
          },
        },
      },
    });

    const cityIds = destinations.map((d) => d.city.id);
    const propertyCounts = await prisma.property.groupBy({
      by: ["cityId"],
      where: { cityId: { in: cityIds }, status: "APPROVED", deletedAt: null, ...publiclyBookableFilter() },
      _count: { _all: true },
    });
    const countByCity = new Map(propertyCounts.map((row) => [row.cityId, row._count._all]));

    return destinations.map((d) => ({
      id: d.id,
      title: d.title,
      slug: d.slug,
      image: d.image,
      cityName: d.city.name,
      countryName: d.city.country.name,
      countryCode: d.city.country.code,
      propertyCount: countByCity.get(d.city.id) ?? 0,
    }));
  } catch {
    // No reachable database yet (local dev without MySQL provisioned) —
    // render an empty state instead of failing the request.
    return [];
  }
}

export type PopularDestination = Awaited<ReturnType<typeof getPopularDestinations>>[number];

export async function getDestinationBySlug(slug: string) {
  try {
    const destination = await prisma.destination.findUnique({
      where: { slug },
      select: {
        id: true,
        title: true,
        slug: true,
        description: true,
        image: true,
        city: {
          select: { id: true, name: true, country: { select: { name: true, code: true } } },
        },
      },
    });
    if (!destination) return null;

    const propertyCount = await prisma.property.count({
      where: {
        cityId: destination.city.id,
        status: "APPROVED",
        deletedAt: null,
        ...publiclyBookableFilter(),
      },
    });

    return {
      id: destination.id,
      title: destination.title,
      slug: destination.slug,
      description: destination.description,
      image: destination.image,
      cityName: destination.city.name,
      countryName: destination.city.country.name,
      countryCode: destination.city.country.code,
      propertyCount,
    };
  } catch {
    return null;
  }
}

export type DestinationDetail = NonNullable<Awaited<ReturnType<typeof getDestinationBySlug>>>;

/**
 * Powers the search bar's destination autocomplete. Deliberately separate
 * from getPopularDestinations() — that one only returns admin-curated
 * marketing "Destination" entries (a handful, with images), which means a
 * real bookable property in a city nobody's curated yet would be
 * unfindable through search. This instead reflects every city that
 * actually has a publicly bookable property, straight from Property/City.
 */
export async function getSearchableDestinations(limit = 50) {
  return cached(`${CACHE_KEYS.searchableDestinations}:${limit}`, CACHE_TTL_SECONDS.short, () =>
    getSearchableDestinationsUncached(limit),
  );
}

async function getSearchableDestinationsUncached(limit: number) {
  try {
    const properties = await prisma.property.findMany({
      where: { status: "APPROVED", deletedAt: null, ...publiclyBookableFilter() },
      select: { city: { select: { id: true, name: true, country: { select: { name: true } } } } },
      distinct: ["cityId"],
      take: limit,
    });

    return properties.map((p) => `${p.city.name}, ${p.city.country.name}`);
  } catch {
    return [];
  }
}
