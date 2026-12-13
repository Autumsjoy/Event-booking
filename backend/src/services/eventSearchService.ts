import { z } from 'zod';
import { Clock } from '../clock';
import { Db } from '../db';
import { ValidationError } from '../errors';
import { EventDto, EventRow, toCents, toEventDto } from '../models';
import { EVENT_COLUMNS } from '../repositories/eventRepository';

const optionalText = z.string().trim().min(1).max(120).optional();
const optionalDate = z
  .string()
  .trim()
  .refine((s) => !Number.isNaN(Date.parse(s)), 'must be a valid date')
  .optional();
const optionalPrice = z.coerce.number().finite().min(0, 'must not be negative').optional();

export const searchSchema = z.object({
  q: optionalText,
  name: optionalText,
  venue: optionalText,
  category: optionalText,
  from: optionalDate,
  to: optionalDate,
  minPrice: optionalPrice,
  maxPrice: optionalPrice,
});
export type SearchParams = z.infer<typeof searchSchema>;

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

/** Escapes LIKE wildcards so user text such as "100%" is matched literally. */
const likePattern = (text: string) => `%${text.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;

/** Searches upcoming events. All supplied filters are combined with AND. */
export class EventSearchService {
  constructor(
    private readonly db: Db,
    private readonly clock: Clock,
  ) {}

  search(params: SearchParams): EventDto[] {
    const { minPrice, maxPrice } = params;
    if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
      throw new ValidationError('minPrice cannot be greater than maxPrice');
    }
    const from = params.from ? new Date(params.from).toISOString() : undefined;
    // A bare date for "to" means "through the end of that day".
    const to = params.to ? new Date(DATE_ONLY.test(params.to) ? `${params.to}T23:59:59.999Z` : params.to).toISOString() : undefined;
    if (from && to && from > to) throw new ValidationError('from cannot be after to');

    const where: string[] = ['date_time > @now'];
    const values: Record<string, unknown> = { now: this.clock().toISOString() };
    const add = (clause: string, key: string, value: unknown) => {
      where.push(clause);
      values[key] = value;
    };

    if (params.q) add(`(name LIKE @q ESCAPE '\\' OR venue LIKE @q ESCAPE '\\')`, 'q', likePattern(params.q));
    if (params.name) add(`name LIKE @name ESCAPE '\\'`, 'name', likePattern(params.name));
    if (params.venue) add(`venue LIKE @venue ESCAPE '\\'`, 'venue', likePattern(params.venue));
    if (params.category) add('LOWER(category) = LOWER(@category)', 'category', params.category);
    if (from) add('date_time >= @from', 'from', from);
    if (to) add('date_time <= @to', 'to', to);
    if (minPrice !== undefined) add('price_cents >= @minCents', 'minCents', toCents(minPrice));
    if (maxPrice !== undefined) add('price_cents <= @maxCents', 'maxCents', toCents(maxPrice));

    const rows = this.db
      .prepare(`SELECT ${EVENT_COLUMNS} FROM events WHERE ${where.join(' AND ')} ORDER BY date_time ASC, id ASC`)
      .all(values) as EventRow[];
    return rows.map(toEventDto);
  }
}
