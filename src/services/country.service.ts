import { prisma } from "@/lib/prisma";

/** Simple id/name list for registration forms — no cities needed there. */
export async function getCountries() {
  try {
    return await prisma.country.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true, flag: true, code: true },
    });
  } catch {
    return [];
  }
}
