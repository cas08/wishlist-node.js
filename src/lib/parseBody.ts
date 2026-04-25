import { z, type ZodType } from 'zod';
import { HttpError } from './httpError.js';

export function parseBody<T>(schema: ZodType<T>, body: unknown): T {
  const result = schema.safeParse(body);
  if (!result.success) {
    throw new HttpError(400, JSON.stringify(z.treeifyError(result.error)));
  }
  return result.data;
}
