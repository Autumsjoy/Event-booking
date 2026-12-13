import { ConflictError } from '../errors';
import { Db, isUniqueViolation } from '../db';
import { EventRow, toCents } from '../models';
import { CreateEventInput, UpdateEventInput } from '../validation/eventSchemas';

export const EVENT_COLUMNS =
  'id, code, name, venue, category, date_time AS dateTime, price_cents AS priceCents, seats_available AS seatsAvailable';

const duplicateCode = () => new ConflictError('An event with this event code already exists');

export class EventRepository {
  constructor(private readonly db: Db) {}

  create(input: CreateEventInput): EventRow {
    try {
      const info = this.db
        .prepare(
          `INSERT INTO events (code, name, venue, category, date_time, price_cents, seats_available)
           VALUES (@code, @name, @venue, @category, @dateTime, @priceCents, @seatsAvailable)`,
        )
        .run({ ...input, priceCents: toCents(input.price) });
      return this.findById(Number(info.lastInsertRowid)) as EventRow;
    } catch (err) {
      if (isUniqueViolation(err)) throw duplicateCode();
      throw err;
    }
  }

  findById(id: number): EventRow | undefined {
    return this.db.prepare(`SELECT ${EVENT_COLUMNS} FROM events WHERE id = ?`).get(id) as EventRow | undefined;
  }

  /** Events whose start time is strictly after `nowIso`, soonest first. */
  listUpcoming(nowIso: string): EventRow[] {
    return this.db
      .prepare(`SELECT ${EVENT_COLUMNS} FROM events WHERE date_time > ? ORDER BY date_time ASC, id ASC`)
      .all(nowIso) as EventRow[];
  }

  /** Applies only the provided fields. Column names come from a fixed whitelist, never from user input. */
  update(id: number, changes: UpdateEventInput): EventRow | undefined {
    const columns: Record<string, string> = {
      code: 'code',
      name: 'name',
      venue: 'venue',
      category: 'category',
      dateTime: 'date_time',
    };
    const sets: string[] = [];
    const params: Record<string, unknown> = { id };
    for (const [key, column] of Object.entries(columns)) {
      const value = changes[key as keyof UpdateEventInput];
      if (value !== undefined) {
        sets.push(`${column} = @${key}`);
        params[key] = value;
      }
    }
    if (changes.price !== undefined) {
      sets.push('price_cents = @priceCents');
      params.priceCents = toCents(changes.price);
    }
    try {
      this.db.prepare(`UPDATE events SET ${sets.join(', ')} WHERE id = @id`).run(params);
    } catch (err) {
      if (isUniqueViolation(err)) throw duplicateCode();
      throw err;
    }
    return this.findById(id);
  }

  delete(id: number): void {
    this.db.prepare('DELETE FROM events WHERE id = ?').run(id);
  }

  hasConfirmedBookings(eventId: number): boolean {
    const row = this.db.prepare(`SELECT 1 AS found FROM bookings WHERE event_id = ? AND status = 'confirmed' LIMIT 1`).get(eventId);
    return row !== undefined;
  }

  incrementSeats(id: number, seats: number): void {
    this.db.prepare('UPDATE events SET seats_available = seats_available + ? WHERE id = ?').run(seats, id);
  }

  /**
   * Atomically takes seats. The `seats_available >= ?` guard in the WHERE clause means two racing
   * bookings can never push the count below zero. Returns false when there were not enough seats.
   */
  decrementSeats(id: number, seats: number): boolean {
    const info = this.db
      .prepare('UPDATE events SET seats_available = seats_available - ? WHERE id = ? AND seats_available >= ?')
      .run(seats, id, seats);
    return info.changes === 1;
  }
}
