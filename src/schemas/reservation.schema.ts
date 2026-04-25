import { z } from 'zod';

export const createReservationSchema = z.object({
  wishItemId: z.uuid(),
});

export type CreateReservationInput = z.infer<typeof createReservationSchema>;
