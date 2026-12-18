import { z } from "zod";

export const reviewSchema = z.object({
  rating: z.number().min(1).max(5)
});

export type Review = z.infer<typeof reviewSchema>;
