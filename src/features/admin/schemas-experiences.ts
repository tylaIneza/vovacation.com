import { z } from "zod";

export const experienceSchema = z.object({
  cityId: z.string().min(1, "Select a city"),
  title: z.string().min(2, "Enter a title"),
  slug: z
    .string()
    .min(2, "Enter a URL slug")
    .regex(/^[a-z0-9-]+$/, "Lowercase letters, numbers, and hyphens only"),
  description: z.string().optional(),
  category: z.enum(["CITY_TOUR", "COOKING_CLASS", "ADVENTURE", "CULTURAL", "WILDLIFE", "WELLNESS"]),
  pricePerPerson: z.number().min(0.01, "Enter a price"),
  currency: z.string().min(1, "Enter a currency"),
  durationMinutes: z.number().int().min(1).optional(),
  maxParticipants: z.number().int().min(1, "Enter a capacity"),
  image: z.string().url("Enter a valid image URL").optional().or(z.literal("")),
  featured: z.boolean(),
  active: z.boolean(),
});

export type ExperienceInput = z.infer<typeof experienceSchema>;

export const experienceAvailabilitySchema = z.object({
  experienceId: z.string().min(1),
  startDate: z.string().min(1, "Select a start date"),
  endDate: z.string().min(1, "Select an end date"),
  timeSlot: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use 24-hour HH:MM format, e.g. 09:00"),
  maxParticipants: z.number().int().min(1, "Enter a capacity"),
  isBlocked: z.boolean(),
});

export type ExperienceAvailabilityInput = z.infer<typeof experienceAvailabilitySchema>;
