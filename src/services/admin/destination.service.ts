import { prisma } from "@/lib/prisma";

export async function getAdminDestinations() {
  try {
    return await prisma.destination.findMany({
      orderBy: { createdAt: "desc" },
      include: { city: { include: { country: true } } },
    });
  } catch {
    return [];
  }
}

export type AdminDestination = Awaited<ReturnType<typeof getAdminDestinations>>[number];
