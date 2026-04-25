import { z } from 'zod';

export const Visibility = z.enum(['PUBLIC', 'PRIVATE']);

export const createWishlistSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(2000).optional(),
  visibility: Visibility.optional(),
});

export const updateWishlistSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().max(2000).nullable().optional(),
  visibility: Visibility.optional(),
});

export type CreateWishlistInput = z.infer<typeof createWishlistSchema>;
export type UpdateWishlistInput = z.infer<typeof updateWishlistSchema>;
