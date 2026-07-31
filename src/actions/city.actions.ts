"use server";

import { prisma } from "@/lib/prisma";
import { requireHotelOwner } from "@/lib/authorization";

/**
 * Cities are only seeded for a handful of countries, so the property forms
 * need a way to add one on the spot for any of the other ~190 countries —
 * otherwise City (a required field) has nothing to select. Open to any
 * partner/admin creating a property, not gated behind a stricter permission,
 * since it's just adding a name to a lookup table.
 */
export async function createCity(countryId: string, name: string) {
  await requireHotelOwner();

  const trimmed = name.trim();
  if (!trimmed) return { success: false as const, error: "Enter a city name" };
  if (trimmed.length > 100) return { success: false as const, error: "City name is too long" };

  const country = await prisma.country.findUnique({ where: { id: countryId } });
  if (!country) return { success: false as const, error: "Select a country first" };

  const existing = await prisma.city.findFirst({ where: { countryId, name: trimmed } });
  if (existing) return { success: true as const, city: existing };

  try {
    const city = await prisma.city.create({ data: { countryId, name: trimmed } });
    return { success: true as const, city };
  } catch {
    // Race with another request creating the same city — fall back to it.
    const raced = await prisma.city.findFirst({ where: { countryId, name: trimmed } });
    if (raced) return { success: true as const, city: raced };
    return { success: false as const, error: "Couldn't add that city — try again" };
  }
}
