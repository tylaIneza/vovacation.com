import { z } from "zod";

export const reviewSchema = z.object({
  bookingId: z.string().min(1),
  rating: z.number().int().min(1).max(5),
  cleanliness: z.number().int().min(1).max(5).optional(),
  comfort: z.number().int().min(1).max(5).optional(),
  location: z.number().int().min(1).max(5).optional(),
  facilities: z.number().int().min(1).max(5).optional(),
  staff: z.number().int().min(1).max(5).optional(),
  title: z.string().max(120).optional(),
  comment: z.string().max(2000).optional(),
});

export type ReviewInput = z.infer<typeof reviewSchema>;

export const editReviewSchema = reviewSchema.omit({ bookingId: true }).extend({
  reviewId: z.string().min(1),
});

export type EditReviewInput = z.infer<typeof editReviewSchema>;
