import { z } from "zod";

export const PROPERTY_TYPE_OPTIONS = [
  "HOTEL",
  "RESORT",
  "APARTMENT",
  "VILLA",
  "GUEST_HOUSE",
  "HOLIDAY_HOME",
] as const;

export const PROPERTY_STATUS_OPTIONS = [
  "DRAFT",
  "PENDING",
  "SUBMITTED",
  "APPROVED",
  "CHANGES_REQUESTED",
  "REJECTED",
  "SUSPENDED",
  "ARCHIVED",
] as const;

export const propertySchema = z.object({
  name: z.string().min(2, "Enter a property name"),
  slug: z
    .string()
    .min(2, "Enter a URL slug")
    .regex(/^[a-z0-9-]+$/, "Lowercase letters, numbers, and hyphens only"),
  description: z.string().optional(),
  propertyType: z.enum(PROPERTY_TYPE_OPTIONS),
  countryId: z.string().min(1, "Select a country"),
  cityId: z.string().min(1, "Select a city"),
  address: z.string().optional(),
  latitude: z.number().min(-90, "Invalid latitude").max(90, "Invalid latitude").optional(),
  longitude: z.number().min(-180, "Invalid longitude").max(180, "Invalid longitude").optional(),
  starRating: z.number().int().min(0).max(5).optional(),
  phone: z.string().optional(),
  email: z.string().email("Enter a valid email").optional().or(z.literal("")),
});

export type PropertyInput = z.infer<typeof propertySchema>;

export const roomSchema = z.object({
  name: z.string().min(1, "Enter a room name"),
  description: z.string().optional(),
  maxGuests: z.number().int().min(1),
  beds: z.number().int().min(1),
  bathroomCount: z.number().int().min(1),
  size: z.number().int().min(0).optional(),
  pricePerNight: z.number().min(0.01, "Enter a price"),
  currency: z.string().min(3).max(3),
  quantity: z.number().int().min(1),
  freeCancellation: z.boolean(),
  payAtProperty: z.boolean(),
});

export type RoomInput = z.infer<typeof roomSchema>;
