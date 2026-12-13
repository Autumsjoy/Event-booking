import { ValidationError } from '../errors';

/** Parses a positive integer route parameter such as `:id`. */
export function parseId(raw: string, label = 'id'): number {
  if (!/^\d+$/.test(raw) || Number(raw) < 1) throw new ValidationError(`Invalid ${label}`);
  return Number(raw);
}
