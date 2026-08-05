import { z } from "zod";

export const experienceCheckoutSchema = z.object({
  experienceId: z.string().min(1),
  availabilityId: z.string().min(1),
  participants: z.number().int().min(1, "At least one participant is required"),
  phone: z.string().min(6, "Enter a valid phone number"),
  nationality: z.string().min(2, "Enter your country"),
});

export type ExperienceCheckoutInput = z.infer<typeof experienceCheckoutSchema>;
