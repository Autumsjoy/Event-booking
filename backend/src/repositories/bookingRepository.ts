import { Db } from '../db';
import { BookingDto, BookingStatus } from '../models';

/** Flat shape returned by the bookings⨝events query. */
interface BookingJoinRow {
  id: number;
  userId: number;
  eventId: number;
  tickets: number;
  totalPriceCents: number;
  bookedAt: string;
  status: BookingStatus;
  cancelledAt: string | null;
  eventCode: string;
  eventName: string;
  eventVenue: string;
  eventCategory: string;
  eventDateTime: string;
}

const SELECT_BOOKING = `
  SELECT b.id, b.user_id AS userId, b.event_id AS eventId, b.tickets,
         b.total_price_cents AS totalPriceCents, b.booked_at AS bookedAt,
         b.status, b.cancelled_at AS cancelledAt,
         e.code AS eventCode, e.name AS eventName, e.venue AS eventVenue,
         e.category AS eventCategory, e.date_time AS eventDateTime
  FROM bookings b JOIN events e ON e.id = b.event_id`;

const toBookingDto = (r: BookingJoinRow): BookingDto => ({
  id: r.id,
  userId: r.userId,
  eventId: r.eventId,
  tickets: r.tickets,
  totalPrice: r.totalPriceCents / 100,
  bookedAt: r.bookedAt,
  status: r.status,
  cancelledAt: r.cancelledAt,
  event: { id: r.eventId, code: r.eventCode, name: r.eventName, venue: r.eventVenue, category: r.eventCategory, dateTime: r.eventDateTime },
});

export class BookingRepository {
  constructor(private readonly db: Db) {}

  create(input: { userId: number; eventId: number; tickets: number; totalPriceCents: number; bookedAt: string }): number {
    const info = this.db
      .prepare(
        `INSERT INTO bookings (user_id, event_id, tickets, total_price_cents, booked_at, status)
         VALUES (@userId, @eventId, @tickets, @totalPriceCents, @bookedAt, 'confirmed')`,
      )
      .run(input);
    return Number(info.lastInsertRowid);
  }

  findById(id: number): BookingDto | undefined {
    const row = this.db.prepare(`${SELECT_BOOKING} WHERE b.id = ?`).get(id) as BookingJoinRow | undefined;
    return row && toBookingDto(row);
  }

  /** Newest first. */
  listForUser(userId: number): BookingDto[] {
    const rows = this.db.prepare(`${SELECT_BOOKING} WHERE b.user_id = ? ORDER BY b.booked_at DESC, b.id DESC`).all(userId) as BookingJoinRow[];
    return rows.map(toBookingDto);
  }

  // ---- cancellation ----
  markCancelled(id: number, cancelledAtIso: string): void {
    this.db.prepare(`UPDATE bookings SET status = 'cancelled', cancelled_at = ? WHERE id = ?`).run(cancelledAtIso, id);
  }
}
