import { z } from 'zod';

export const enrichInputSchema = z.object({
  url: z.url(),
});

export type EnrichInput = z.infer<typeof enrichInputSchema>;

export const enrichOutputSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(2000).nullable(),
  priceCents: z.number().int().min(0).nullable(),
  currency: z
    .string()
    .regex(/^[A-Z]{3}$/)
    .nullable(),
  imageUrl: z.url().nullable(),
  source: z.enum(['ai', 'fallback']).optional(),
});

export type EnrichOutput = z.infer<typeof enrichOutputSchema>;
