import { z } from "zod";

export const checkoutSchema = z
  .object({
    roomId: z.string().min(1),
    checkIn: z.string().refine((v) => !Number.isNaN(Date.parse(v)), "Invalid check-in date"),
    checkOut: z.string().refine((v) => !Number.isNaN(Date.parse(v)), "Invalid check-out date"),
    adults: z.number().int().min(1, "At least one adult is required"),
    children: z.number().int().min(0),
    phone: z.string().min(6, "Enter a valid phone number"),
    nationality: z.string().min(2, "Enter your country"),
    couponCode: z.string().optional(),
    giftCardCode: z.string().optional(),
    loyaltyPointsToRedeem: z.number().int().min(0).optional(),
  })
  .refine((data) => Date.parse(data.checkOut) > Date.parse(data.checkIn), {
    message: "Check-out must be after check-in",
    path: ["checkOut"],
  })
  .refine(
    (data) => {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      return Date.parse(data.checkIn) >= today.getTime();
    },
    { message: "Check-in can't be in the past", path: ["checkIn"] },
  );

export type CheckoutInput = z.infer<typeof checkoutSchema>;
