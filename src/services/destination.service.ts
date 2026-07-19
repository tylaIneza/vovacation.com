import { prisma } from "@/lib/prisma";
import { publiclyBookableFilter } from "@/lib/property-visibility";

export async function getPopularDestinations(limit = 12) {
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
