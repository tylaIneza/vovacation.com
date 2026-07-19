import type { Prisma } from "@prisma/client";

/**
 * A property must not appear in public search/browse just because an admin
 * or partner account created it and an admin approved it — it also needs
 * real room inventory and at least one open availability date. Spread this
 * into any public-facing Property `where` clause alongside `status: "APPROVED"`.
 */
export function publiclyBookableFilter(): Prisma.PropertyWhereInput {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  return {
    rooms: {
      some: {
        deletedAt: null,
        status: "AVAILABLE",
        availability: { some: { isBlocked: false, date: { gte: startOfToday } } },
      },
    },
  };
}
