import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";

export async function getAdminProperties(filters?: { status?: string; search?: string }) {
  try {
    const where: Prisma.PropertyWhereInput = { deletedAt: null };
    if (filters?.status) where.status = filters.status as Prisma.EnumPropertyStatusFilter["equals"];
    if (filters?.search) {
      where.OR = [
        { name: { contains: filters.search } },
        { slug: { contains: filters.search } },
      ];
    }

    return await prisma.property.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 100,
      include: {
        city: { select: { name: true } },
        country: { select: { name: true } },
        images: { take: 1, orderBy: { order: "asc" } },
        owner: { select: { firstName: true, lastName: true, role: true } },
        _count: { select: { rooms: true, bookings: true } },
      },
    });
  } catch {
    return [];
  }
}

export type AdminProperty = Awaited<ReturnType<typeof getAdminProperties>>[number];

/**
 * The "trash" view (/admin/properties/deleted) — the counterpart to
 * getAdminProperties' `deletedAt: null` default. Its own function rather
 * than a third filter axis bolted onto getAdminProperties: the ordering
 * (by deletedAt, not createdAt) and the whole reason for querying it
 * (finding something to restore or permanently delete) are different
 * enough to not share one function cleanly.
 */
export async function getDeletedProperties() {
  try {
    return await prisma.property.findMany({
      where: { deletedAt: { not: null } },
      orderBy: { deletedAt: "desc" },
      take: 100,
      include: {
        city: { select: { name: true } },
        country: { select: { name: true } },
        owner: { select: { firstName: true, lastName: true, role: true } },
        _count: { select: { bookings: true } },
      },
    });
  } catch {
    return [];
  }
}

export type DeletedProperty = Awaited<ReturnType<typeof getDeletedProperties>>[number];

export async function getAdminPropertyById(id: string) {
  try {
    return await prisma.property.findUnique({
      where: { id },
      include: {
        images: { orderBy: { order: "asc" } },
        rooms: { where: { deletedAt: null }, orderBy: { createdAt: "asc" }, include: { images: true } },
        amenities: { include: { amenity: true } },
        country: true,
        city: true,
      },
    });
  } catch {
    return null;
  }
}

export type AdminPropertyDetail = NonNullable<Awaited<ReturnType<typeof getAdminPropertyById>>>;

/**
 * Everything a reviewer needs to inspect a submission — deliberately never
 * selects passwordHash/twoFactorSecret on the owner relation.
 */
export async function getPropertyForReview(id: string) {
  try {
    return await prisma.property.findUnique({
      where: { id },
      include: {
        images: { orderBy: { order: "asc" } },
        amenities: { include: { amenity: true } },
        rooms: {
          where: { deletedAt: null },
          orderBy: { createdAt: "asc" },
          include: {
            images: { orderBy: { order: "asc" } },
            availability: { orderBy: { date: "asc" } },
          },
        },
        country: true,
        city: true,
        owner: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
            businessName: true,
            role: true,
            emailVerified: true,
            createdAt: true,
            country: { select: { name: true } },
          },
        },
        reviewedBy: { select: { firstName: true, lastName: true } },
      },
    });
  } catch {
    return null;
  }
}

export type PropertyForReview = NonNullable<Awaited<ReturnType<typeof getPropertyForReview>>>;

export async function getCountriesWithCities() {
  try {
    return await prisma.country.findMany({
      orderBy: { name: "asc" },
      include: { cities: { orderBy: { name: "asc" } } },
    });
  } catch {
    return [];
  }
}

export async function getAllAmenities() {
  try {
    return await prisma.amenity.findMany({ orderBy: { name: "asc" } });
  } catch {
    return [];
  }
}

// Lightweight picker list for admin forms (e.g. Deal's property select) that
// only need an id/name, not the full getAdminProperties() shape.
export async function getPropertyOptions() {
  try {
    return await prisma.property.findMany({
      where: { status: "APPROVED", deletedAt: null },
      orderBy: { name: "asc" },
      select: { id: true, name: true, slug: true },
    });
  } catch {
    return [];
  }
}
