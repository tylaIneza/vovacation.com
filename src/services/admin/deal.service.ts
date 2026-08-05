import { prisma } from "@/lib/prisma";

export async function getAdminDeals() {
  try {
    return await prisma.deal.findMany({
      orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
      include: { property: { select: { name: true, slug: true } } },
    });
  } catch {
    return [];
  }
}

export type AdminDeal = Awaited<ReturnType<typeof getAdminDeals>>[number];
