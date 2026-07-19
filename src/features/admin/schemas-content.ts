import { z } from "zod";

export const destinationSchema = z.object({
  cityId: z.string().min(1, "Select a city"),
  title: z.string().min(2, "Enter a title"),
  slug: z
    .string()
    .min(2, "Enter a URL slug")
    .regex(/^[a-z0-9-]+$/, "Lowercase letters, numbers, and hyphens only"),
  description: z.string().optional(),
  image: z.string().url("Enter a valid image URL").optional().or(z.literal("")),
  featured: z.boolean(),
});

export type DestinationInput = z.infer<typeof destinationSchema>;

export const couponSchema = z.object({
  code: z
    .string()
    .min(3, "Enter a code")
    .regex(/^[A-Z0-9]+$/, "Uppercase letters and numbers only"),
  discountType: z.enum(["PERCENTAGE", "FIXED"]),
  value: z.number().min(0.01, "Enter a value"),
  expiryDate: z.string().optional(),
  active: z.boolean(),
});

export type CouponInput = z.infer<typeof couponSchema>;
