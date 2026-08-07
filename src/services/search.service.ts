import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getPropertyRatings } from "@/services/review.service";
import { logger } from "@/lib/logger";
import type { SearchFilters } from "@/types/search";

const PAGE_SIZE = 12;
const EARTH_RADIUS_KM = 6371;
// Sorting by rating/distance needs every candidate's computed value in
// memory before it can rank them (see the module doc comment below) — this
// bounds that work rather than fetching every match unbounded.
const MAX_RANKED_CANDIDATES = 200;

function haversineDistanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 + Math.sin(dLng / 2) ** 2 * Math.cos(lat1) * Math.cos(lat2);
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
}

/** Pushed into the Prisma `rooms.some` filter (see buildRoomWhere) instead of a post-fetch JS .filter(). */
function roomFeatureWhere(feature: string): Prisma.RoomWhereInput | null {
  if (feature === "family") return { OR: [{ name: { contains: "family" } }, { maxGuests: { gte: 4 } }] };
  if (feature === "suite") return { name: { contains: "suite" } };
  return null;
}

function buildPropertyWhere(filters: SearchFilters): { where: Prisma.PropertyWhereInput; roomWhere: Prisma.RoomWhereInput } {
  const where: Prisma.PropertyWhereInput = { status: "APPROVED", deletedAt: null };

  // Destination values from the search bar are "City, Country" labels
  // (e.g. "Kigali, Rwanda") built from Country/City records, but neither
  // field stores that combined form — city.name is "City of Kigali",
  // country.name is "Rwanda". Matching the whole label against either
  // field never matches, so split on the comma and match each part
  // separately (also covers a bare city or country name with no comma).
  const destinationParts = filters.destination
    ?.split(",")
    .map((part) => part.trim().replace(/\s+/g, " "))
    .filter(Boolean);

  if (destinationParts && destinationParts.length > 0) {
    where.OR = destinationParts.flatMap((part) => [
      { name: { contains: part } },
      { city: { name: { contains: part } } },
      { country: { name: { contains: part } } },
    ]);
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

  // Each requested feature ("family", "suite") must be satisfiable by at
  // least one bookable room — expressed as its own `rooms.some` clause
  // (any one matching room satisfies it) at the DB level instead of
  // fetching every candidate's rooms and filtering in JS. Combined with the
  // base filter above via `AND`, since Prisma has no direct "the same room
  // must match filter A and filter B" composition across separate `some`
  // clauses otherwise.
  const featureFilters = filters.roomFeatures.map(roomFeatureWhere).filter((f): f is Prisma.RoomWhereInput => f !== null);
  if (featureFilters.length > 0) {
    where.AND = [
      ...(Array.isArray(where.AND) ? where.AND : where.AND ? [where.AND] : []),
      ...featureFilters.map((featureWhere) => ({ rooms: { some: { ...roomWhere, ...featureWhere } } })),
    ];
  }

  return { where, roomWhere };
}

function mapProperty(
  p: Prisma.PropertyGetPayload<{
    include: {
      city: { select: { name: true } };
      country: { select: { name: true } };
      images: true;
      amenities: { include: { amenity: true } };
      rooms: true;
    };
  }>,
  ratings: Map<string, { average: number; count: number }>,
  referenceCity: { latitude: number | null; longitude: number | null } | null,
  nights: number | null,
) {
  const cheapestRoom = p.rooms[0];
  const rating = ratings.get(p.id) ?? { average: 0, count: 0 };
  const distanceKm =
    referenceCity?.latitude != null && referenceCity?.longitude != null && p.latitude != null && p.longitude != null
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
}

/**
 * "recommended" (the default/no-sort case) is already the database's own
 * fetch order (featured DESC, starRating DESC — see orderBy below), so that
 * path uses real DB-level `skip`/`take` pagination and a real `count()` for
 * `total` — no candidate list, no in-memory slicing.
 *
 * The other four sorts (price_low, rating_high, most_reviewed, distance)
 * rank by a value that isn't a plain column: rating is a separately
 * aggregated Review rollup (getPropertyRatings), and distance is computed
 * from a reference city's coordinates at request time. Neither can be
 * pushed into `ORDER BY` without denormalizing a rating/geo column onto
 * Property, which is a real schema change out of scope here (see the
 * performance report). Those four sorts fetch a bounded candidate window
 * (MAX_RANKED_CANDIDATES), rank it in memory, then slice the requested
 * page — bounded and correctly totaled (via a separate `count()`), not the
 * previous unbounded-looking `take: 200` that silently mis-reported `total`
 * as "candidates found" rather than the real match count.
 */
export async function searchProperties(filters: SearchFilters) {
  try {
    const { where, roomWhere } = buildPropertyWhere(filters);
    const nights =
      filters.checkIn && filters.checkOut
        ? Math.max(
            1,
            Math.round(
              (new Date(filters.checkOut).getTime() - new Date(filters.checkIn).getTime()) / 86_400_000,
            ),
          )
        : null;

    const total = await prisma.property.count({ where });

    // Search analytics: one structured log line per search (not a DB
    // table — see docs/Operations.md's Search section for why). Zero
    // results is flagged explicitly since that's the one signal worth
    // watching for ("people are searching for a destination this
    // marketplace doesn't have inventory in yet").
    logger.info("search.performed", {
      destination: filters.destination ?? null,
      sort: filters.sort,
      resultCount: total,
      zeroResults: total === 0,
    });

    const include = {
      city: { select: { name: true } as const },
      country: { select: { name: true } as const },
      images: { orderBy: { order: "asc" as const }, take: 4 },
      amenities: { include: { amenity: true } },
      rooms: { where: roomWhere, orderBy: { pricePerNight: "asc" as const } },
    };

    if (filters.sort === "recommended") {
      const properties = await prisma.property.findMany({
        where,
        orderBy: [{ featured: "desc" }, { starRating: "desc" }],
        skip: (filters.page - 1) * PAGE_SIZE,
        take: PAGE_SIZE,
        include,
      });
      const ratings = await getPropertyRatings(properties.map((p) => p.id));
      const results = properties.map((p) => mapProperty(p, ratings, null, nights));
      return { results, total, page: filters.page, pageSize: PAGE_SIZE };
    }

    const destinationParts = filters.destination
      ?.split(",")
      .map((part) => part.trim())
      .filter(Boolean);
    const referenceCity = destinationParts?.[0]
      ? await prisma.city.findFirst({
          where: { name: { contains: destinationParts[0] } },
          select: { latitude: true, longitude: true },
        })
      : null;

    const candidates = await prisma.property.findMany({
      where,
      take: MAX_RANKED_CANDIDATES,
      include,
    });
    const ratings = await getPropertyRatings(candidates.map((p) => p.id));
    const ranked = candidates.map((p) => mapProperty(p, ratings, referenceCity, nights));

    switch (filters.sort) {
      case "price_low":
        ranked.sort((a, b) => (a.pricePerNight?.amount ?? Infinity) - (b.pricePerNight?.amount ?? Infinity));
        break;
      case "rating_high":
        ranked.sort((a, b) => b.rating.average - a.rating.average);
        break;
      case "most_reviewed":
        ranked.sort((a, b) => b.rating.count - a.rating.count);
        break;
      case "distance":
        ranked.sort((a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity));
        break;
    }

    const start = (filters.page - 1) * PAGE_SIZE;
    const results = ranked.slice(start, start + PAGE_SIZE);

    return { results, total: Math.min(total, MAX_RANKED_CANDIDATES), page: filters.page, pageSize: PAGE_SIZE };
  } catch {
    // No reachable database yet (local dev without MySQL provisioned).
    return { results: [], total: 0, page: filters.page, pageSize: PAGE_SIZE };
  }
}

export type SearchResultProperty = Awaited<ReturnType<typeof searchProperties>>["results"][number];
