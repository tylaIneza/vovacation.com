import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getPropertyRatings } from "@/services/review.service";
import type { SearchFilters } from "@/types/search";

const PAGE_SIZE = 12;
const EARTH_RADIUS_KM = 6371;

function haversineDistanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 + Math.sin(dLng / 2) ** 2 * Math.cos(lat1) * Math.cos(lat2);
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
}

function matchesRoomFeature(roomName: string, maxGuests: number, feature: string) {
  const name = roomName.toLowerCase();
  if (feature === "family") return name.includes("family") || maxGuests >= 4;
  if (feature === "suite") return name.includes("suite");
  return false;
}

export async function searchProperties(filters: SearchFilters) {
  try {
    const where: Prisma.PropertyWhereInput = { status: "APPROVED", deletedAt: null };

    if (filters.destination) {
      where.OR = [
        { name: { contains: filters.destination } },
        { city: { name: { contains: filters.destination } } },
        { country: { name: { contains: filters.destination } } },
      ];
    }

    if (filters.minStarRating) {
      where.starRating = { gte: filters.minStarRating };
    }

    if (filters.propertyTypes.length > 0) {
      where.propertyType = { in: filters.propertyTypes as Prisma.EnumPropertyTypeFilter["in"] };
    }

    if (filters.amenities.length > 0) {
      where.AND = filters.amenities.map((name) => ({
        amenities: { some: { amenity: { name } } },
      }));
    }

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    // A property isn't publicly bookable just because it's APPROVED — it
    // also needs at least one available room with an open availability date.
    const roomWhere: Prisma.RoomWhereInput = {
      status: "AVAILABLE",
      deletedAt: null,
      availability: { some: { isBlocked: false, date: { gte: startOfToday } } },
    };
    if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
      roomWhere.pricePerNight = {
        ...(filters.minPrice !== undefined ? { gte: filters.minPrice } : {}),
        ...(filters.maxPrice !== undefined ? { lte: filters.maxPrice } : {}),
      };
    }
    if (filters.freeCancellation) roomWhere.freeCancellation = true;
    if (filters.payLater) roomWhere.payAtProperty = true;
    where.rooms = { some: roomWhere };

    const referenceCity = filters.destination
      ? await prisma.city.findFirst({
          where: { name: { contains: filters.destination } },
          select: { latitude: true, longitude: true },
        })
      : null;

    const properties = await prisma.property.findMany({
      where,
      take: 200,
      include: {
        city: { select: { name: true } },
        country: { select: { name: true } },
        images: { orderBy: { order: "asc" }, take: 4 },
        amenities: { include: { amenity: true } },
        rooms: { where: roomWhere, orderBy: { pricePerNight: "asc" } },
      },
    });

    const ratings = await getPropertyRatings(properties.map((p) => p.id));

    const nights =
      filters.checkIn && filters.checkOut
        ? Math.max(
            1,
            Math.round(
              (new Date(filters.checkOut).getTime() - new Date(filters.checkIn).getTime()) /
                86_400_000,
            ),
          )
        : null;

    let results = properties
      .filter((p) => {
        if (filters.roomFeatures.length === 0) return true;
        return filters.roomFeatures.every((feature) =>
          p.rooms.some((room) => matchesRoomFeature(room.name, room.maxGuests, feature)),
        );
      })
      .map((p) => {
        const cheapestRoom = p.rooms[0];
        const rating = ratings.get(p.id) ?? { average: 0, count: 0 };
        const distanceKm =
          referenceCity?.latitude != null &&
          referenceCity?.longitude != null &&
          p.latitude != null &&
          p.longitude != null
            ? haversineDistanceKm(
                { lat: referenceCity.latitude, lng: referenceCity.longitude },
                { lat: p.latitude, lng: p.longitude },
              )
            : null;

        return {
          id: p.id,
          slug: p.slug,
          name: p.name,
          type: p.propertyType,
          starRating: p.starRating,
          cityName: p.city.name,
          countryName: p.country.name,
          latitude: p.latitude,
          longitude: p.longitude,
          images: p.images.map((img) => img.url),
          amenities: p.amenities.map((pa) => pa.amenity.name),
          rating,
          distanceKm,
          pricePerNight: cheapestRoom
            ? { amount: cheapestRoom.pricePerNight.toNumber(), currency: cheapestRoom.currency }
            : null,
          totalStayPrice:
            cheapestRoom && nights
              ? { amount: cheapestRoom.pricePerNight.toNumber() * nights, currency: cheapestRoom.currency }
              : null,
          nights,
          freeCancellation: p.rooms.some((r) => r.freeCancellation),
          availableRooms: p.rooms.length,
        };
      });

    switch (filters.sort) {
      case "price_low":
        results.sort((a, b) => (a.pricePerNight?.amount ?? Infinity) - (b.pricePerNight?.amount ?? Infinity));
        break;
      case "rating_high":
        results.sort((a, b) => b.rating.average - a.rating.average);
        break;
      case "most_reviewed":
        results.sort((a, b) => b.rating.count - a.rating.count);
        break;
      case "distance":
        results.sort((a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity));
        break;
      default:
        // "recommended" — featured + star rating, already the DB fetch order
        break;
    }

    const total = results.length;
    const start = (filters.page - 1) * PAGE_SIZE;
    results = results.slice(start, start + PAGE_SIZE);

    return { results, total, page: filters.page, pageSize: PAGE_SIZE };
  } catch {
    // No reachable database yet (local dev without MySQL provisioned).
    return { results: [], total: 0, page: filters.page, pageSize: PAGE_SIZE };
  }
}

export type SearchResultProperty = Awaited<ReturnType<typeof searchProperties>>["results"][number];
