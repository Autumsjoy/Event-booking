import { Clock } from '../clock';
import { Db } from '../db';
import { NotFoundError, ValidationError } from '../errors';
import { BookingDto } from '../models';
import { BookingRepository } from '../repositories/bookingRepository';
import { EventRepository } from '../repositories/eventRepository';

export class BookingService {
  constructor(
    private readonly db: Db,
    private readonly events: EventRepository,
    private readonly bookings: BookingRepository,
    private readonly clock: Clock,
  ) {}

  /**
   * Books `tickets` seats. Runs in one transaction so the seat decrement and the booking row
   * either both happen or neither does.
   */
  book(userId: number, eventId: number, tickets: number): BookingDto {
    const now = this.clock();
    const bookingId = this.db.transaction(() => {
      const event = this.events.findById(eventId);
      if (!event) throw new NotFoundError('Event not found');
      if (event.dateTime <= now.toISOString()) throw new ValidationError('This event has already started and can no longer be booked');
      if (event.seatsAvailable === 0) throw new ValidationError('This event is sold out');
      if (tickets > event.seatsAvailable) {
        throw new ValidationError(`Only ${event.seatsAvailable} seats available`);
      }
      if (!this.events.decrementSeats(eventId, tickets)) throw new ValidationError('Not enough seats available');

      return this.bookings.create({
        userId,
        eventId,
        tickets,
        // Price is captured now so later price changes never alter what the customer paid.
        totalPriceCents: event.priceCents * tickets,
        bookedAt: now.toISOString(),
      });
    })();
    return this.bookings.findById(bookingId) as BookingDto;
  }

  listForUser(userId: number): BookingDto[] {
    return this.bookings.listForUser(userId);
  }
}
