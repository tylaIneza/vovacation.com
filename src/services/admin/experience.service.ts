import { prisma } from "@/lib/prisma";

export async function getAdminExperiences() {
  try {
    return await prisma.experience.findMany({
      where: { deletedAt: null },
      orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
      include: {
        city: { include: { country: true } },
        _count: { select: { bookings: true } },
      },
    });
  } catch {
    return [];
  }
}

export type AdminExperience = Awaited<ReturnType<typeof getAdminExperiences>>[number];

export async function getAdminExperienceById(id: string) {
  try {
    return await prisma.experience.findFirst({
      where: { id, deletedAt: null },
      include: {
        city: { include: { country: true } },
        availability: { orderBy: [{ date: "asc" }, { timeSlot: "asc" }] },
      },
    });
  } catch {
    return null;
  }
}

export type AdminExperienceDetail = NonNullable<Awaited<ReturnType<typeof getAdminExperienceById>>>;
