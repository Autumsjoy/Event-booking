import { z } from 'zod';

const text = (label: string, max: number) =>
  z.string({ required_error: `${label} is required`, invalid_type_error: `${label} must be text` }).trim().min(1, `${label} is required`).max(max, `${label} is too long`);

const isoDate = z
  .string({ required_error: 'Date and time is required', invalid_type_error: 'Date and time must be text' })
  .refine((s) => !Number.isNaN(Date.parse(s)), 'Enter a valid date and time')
  .transform((s) => new Date(s).toISOString());

const wholeNumber = (label: string, min: number) =>
  z
    .number({ required_error: `${label} is required`, invalid_type_error: `${label} must be a number` })
    .int(`${label} must be a whole number`)
    .min(min, `${label} must be at least ${min}`);

const eventFields = {
  // Codes are compared case-insensitively, so we normalise to upper case up front.
  code: text('Event code', 30)
    .transform((s) => s.toUpperCase())
    .refine((s) => /^[A-Z0-9_-]+$/.test(s), 'Event code may only contain letters, numbers, "-" and "_"'),
  name: text('Name', 120),
  venue: text('Venue', 120),
  category: text('Category', 40).transform((s) => s.toLowerCase()),
  dateTime: isoDate,
  price: z
    .number({ required_error: 'Price is required', invalid_type_error: 'Price must be a number' })
    .finite()
    .min(0, 'Price cannot be negative')
    .max(1_000_000, 'Price is too high'),
};

export const createEventSchema = z.object({ ...eventFields, seatsAvailable: wholeNumber('Seats available', 0) });

/** Seats are changed through the add-seats endpoint, so they are not part of a general update. */
export const updateEventSchema = z
  .object(eventFields)
  .partial()
  .refine((v) => Object.keys(v).length > 0, 'Provide at least one field to update');

export const addSeatsSchema = z.object({ seats: wholeNumber('Seats', 1) });

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
