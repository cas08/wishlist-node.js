import { HttpError } from './httpError.js';

export function param(value: string | string[] | undefined, name: string): string {
  if (typeof value === 'string' && value.length > 0) return value;
  throw new HttpError(400, `Missing or invalid path parameter: ${name}`);
}
