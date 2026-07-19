import { prisma } from "@/lib/prisma";
import { getPropertyRatings } from "@/services/review.service";

export async function getUserWishlist(userId: string) {
  try {
    const entries = await prisma.wishlist.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      include: {
        property: {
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
        },
      },
    });

    const ratings = await getPropertyRatings(entries.map((e) => e.property.id));

    return entries.map(({ property: p }) => ({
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

export async function isPropertyWishlisted(userId: string, propertyId: string) {
  const entry = await prisma.wishlist.findUnique({
    where: { userId_propertyId: { userId, propertyId } },
  });
  return Boolean(entry);
}
