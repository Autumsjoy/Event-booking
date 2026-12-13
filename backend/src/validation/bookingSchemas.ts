import { z } from 'zod';

/** "tickets" must be a real JSON number that is a whole number ≥ 1 (so "2" or 1.5 are rejected). */
export const bookSchema = z.object({
  tickets: z
    .number({ required_error: 'tickets is required', invalid_type_error: 'tickets must be a whole number of at least 1' })
    .int('tickets must be a whole number of at least 1')
    .min(1, 'tickets must be a whole number of at least 1'),
});
