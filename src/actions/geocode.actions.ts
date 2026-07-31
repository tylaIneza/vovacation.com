"use server";

import { prisma } from "@/lib/prisma";
import { requireHotelOwner } from "@/lib/authorization";
import { createCity } from "@/actions/city.actions";

interface NominatimAddress {
  country_code?: string;
  city?: string;
  town?: string;
  village?: string;
  municipality?: string;
  county?: string;
}

interface NominatimResponse {
  address?: NominatimAddress;
}

/**
 * Turns GPS coordinates from "Use my current location" into a Country/City
 * selection — via OpenStreetMap's free Nominatim reverse-geocoding API (same
 * free-tier service family as the map tiles already in use; no API key).
 * Only meant for the occasional lookup a property form triggers, not bulk
 * use — Nominatim's usage policy caps light/public use at ~1 request/sec.
 */
export async function reverseGeocodeLocation(lat: number, lng: number) {
  await requireHotelOwner();

  let data: NominatimResponse;
  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=10&addressdetails=1`,
      {
        headers: {
          "User-Agent": "VOVACATION.com property form (https://vovacation.com)",
        },
      },
    );
    if (!response.ok) throw new Error(`Nominatim responded ${response.status}`);
    data = await response.json();
  } catch {
    return { success: false as const, error: "Couldn't detect your country and city — select them manually." };
  }

  const countryCode = data.address?.country_code?.toUpperCase();
  const cityName =
    data.address?.city ?? data.address?.town ?? data.address?.village ?? data.address?.municipality ?? data.address?.county;

  if (!countryCode) {
    return { success: false as const, error: "Couldn't detect your country and city — select them manually." };
  }

  const country = await prisma.country.findUnique({ where: { code: countryCode } });
  if (!country) {
    return { success: false as const, error: "Detected country isn't in our list yet — select manually." };
  }

  if (!cityName) {
    return {
      success: true as const,
      countryId: country.id,
      countryName: country.name,
      city: null,
    };
  }

  const cityResult = await createCity(country.id, cityName);
  return {
    success: true as const,
    countryId: country.id,
    countryName: country.name,
    city: cityResult.success ? cityResult.city : null,
  };
}
